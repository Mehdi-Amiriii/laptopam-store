
import os, tempfile, re, glob, shutil, sqlite3
tmp = tempfile.mkdtemp()
os.environ["RETECH_DATA_DIR"] = tmp
os.environ["SMTP_HOST"] = ""          # force outbox mode for the test
from fastapi.testclient import TestClient
from app.main import app
from app import mailer

def outbox_links(kind):
    files = sorted(glob.glob(os.path.join(tmp, "outbox", "*.html")))
    links = []
    for f in files:
        links += re.findall(r'href="([^"]*' + kind + r'\?token=[^"]+)"', open(f, encoding="utf-8").read())
    return links

def show(label, r):
    try: body = r.json()
    except Exception: body = r.text[:80]
    print(label, r.status_code, str(body)[:160])

with TestClient(app) as c:
    show("me anon", c.get("/api/auth/me"))
    show("weak pw", c.post("/api/auth/register", json={"username": "ali_r", "email": "ali@gmail.com", "password": "12345678"}))
    show("bad username", c.post("/api/auth/register", json={"username": "1ali", "email": "ali@gmail.com", "password": "abcd1234"}))
    show("register", c.post("/api/auth/register", json={"username": "ali_r", "email": "Ali@Gmail.com", "password": "abcd1234", "full_name": "علی رضایی"}))
    show("me", c.get("/api/auth/me"))
    show("dup username", c.post("/api/auth/register", json={"username": "ALI_R", "email": "x@gmail.com", "password": "abcd1234"}))
    show("dup email", c.post("/api/auth/register", json={"username": "other", "email": "ali@gmail.com", "password": "abcd1234"}))
    links = outbox_links("verify"); print("verify links", len(links))
    token = links[0].split("token=")[1]
    show("verify", c.post("/api/auth/verify", json={"token": token}))
    show("verify reuse", c.post("/api/auth/verify", json={"token": token}))
    print("verified:", c.get("/api/auth/me").json()["user"]["email_verified"])
    show("logout", c.post("/api/auth/logout"))
    show("me after logout", c.get("/api/auth/me"))
    for i in range(6):
        r = c.post("/api/auth/login", json={"identifier": "ali_r", "password": "wrong" + str(i)})
    show("6th wrong", r)
    show("7th (rate limited)", c.post("/api/auth/login", json={"identifier": "ali_r", "password": "abcd1234"}))
    show("login by email other key", c.post("/api/auth/login", json={"identifier": "ALI@gmail.com", "password": "abcd1234"}))
    # forgot / reset
    c.post("/api/auth/logout")
    show("forgot unknown", c.post("/api/auth/forgot", json={"email": "nobody@gmail.com"}))
    show("forgot", c.post("/api/auth/forgot", json={"email": "ali@gmail.com"}))
    reset = outbox_links("reset"); print("reset links", len(reset))
    rt = reset[-1].split("token=")[1]
    show("reset weak", c.post("/api/auth/reset", json={"token": rt, "password": "short"}))
    show("reset", c.post("/api/auth/reset", json={"token": rt, "password": "newpass99"}))
    show("old pw fails", c.post("/api/auth/login", json={"identifier": "ali_r", "password": "abcd1234"}))
    show("new pw", c.post("/api/auth/login", json={"identifier": "ali_r", "password": "newpass99"}))
    # profile + addresses
    show("profile", c.put("/api/account/profile", json={"full_name": "علی رضایی", "phone": "۰۹۱۲۳۳۳۴۴۵۵", "email": "ali@gmail.com"}))
    show("address", c.post("/api/account/addresses", json={"receiver": "علی رضایی", "phone": "09123334455", "province": "تهران", "city": "تهران", "address": "خیابان انقلاب، پلاک ۴۲، واحد ۵", "postal_code": "۱۱۱۱۱۲۲۲۲۲"}))
    show("addresses", c.get("/api/account/addresses"))
    # order linked to account
    ls = c.get("/api/laptops").json()
    r = c.post("/api/orders", json={"items": [{"kind": "laptop", "slug": ls[0]["slug"]}, {"kind": "accessory", "slug": "mouse-wireless"}],
        "shipping_method": "courier", "payment_method": "online",
        "customer": {"name": "علی رضایی", "phone": "09123334455", "province": "تهران", "city": "تهران", "address": "خیابان انقلاب، پلاک ۴۲، واحد ۵", "postal_code": "1111122222"}})
    show("order", r); code = r.json()["code"]
    show("my orders", c.get("/api/account/orders"))
    show("my order detail", c.get(f"/api/account/orders/{code}"))
    order_mails = [f for f in glob.glob(os.path.join(tmp, "outbox", "*.html")) if code in open(f, encoding="utf-8").read()]
    print("order emails", len(order_mails))
    c.post("/api/admin/login", json={"password": "admin1234"})
    show("ship", c.put(f"/api/admin/orders/{code}", json={"status": "processing"}))
    order_mails = [f for f in glob.glob(os.path.join(tmp, "outbox", "*.html")) if code in open(f, encoding="utf-8").read()]
    print("order emails after status", len(order_mails))
    show("customers", c.get("/api/admin/customers"))
    show("disable", c.put("/api/admin/customers/1", json={"active": False}))
    show("me disabled", c.get("/api/auth/me"))
    show("pw change unauth", c.put("/api/account/password", json={"current_password": "newpass99", "new_password": "another11"}))
    print("password stored hashed:", sqlite3.connect(os.path.join(tmp, "shop.db")).execute("select password_hash from users").fetchone()[0][:20])

# migration test: v2 database with an order keeps data
mig = tempfile.mkdtemp()
src = os.path.join(mig, "shop.db")
con = sqlite3.connect(src)
from app import db as dbmod
v2_schema = dbmod.SCHEMA.split("CREATE TABLE IF NOT EXISTS users")[0]
con.executescript(v2_schema)
con.execute("INSERT INTO accessories (slug,name,category,description,price,stock) VALUES ('x','X','c','X اورجینال با ۷ روز ضمانت بازگشت و ۶ ماه گارانتی فروشگاه.',1000,5)")
con.execute("INSERT INTO orders (code,status,customer_name,phone,shipping_method,payment_method,subtotal,total) VALUES ('RT-OLD','delivered','old','09120000000','post','online',1,1)")
con.execute("PRAGMA user_version = 2"); con.commit(); con.close()
dbmod.DB_PATH = __import__("pathlib").Path(src); dbmod.UPLOAD_DIR = __import__("pathlib").Path(mig) / "uploads"
dbmod.init_db()
con = sqlite3.connect(src)
print("migrated version", con.execute("PRAGMA user_version").fetchone()[0],
      "old order kept", con.execute("select code, email, user_id from orders").fetchall(),
      "desc", con.execute("select description from accessories").fetchone()[0])
