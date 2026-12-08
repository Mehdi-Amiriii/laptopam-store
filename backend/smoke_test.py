
import os, tempfile, io
os.environ["RETECH_DATA_DIR"] = tempfile.mkdtemp()
from fastapi.testclient import TestClient
from PIL import Image
from app.main import app

def show(label, r):
    body = r.json() if r.headers.get("content-type","").startswith("application/json") else r.text[:100]
    print(label, r.status_code, (str(body)[:230]))

with TestClient(app) as c:
    ls = c.get("/api/laptops").json()
    print("laptops", len(ls), "first", ls[0]["slug"], ls[0]["status"])
    acc = c.get("/api/accessories").json()
    print("accessories", len(acc), [a["stock"] for a in acc][:5])
    show("acc detail", c.get(f"/api/accessories/{acc[7]['slug']}"))
    show("search", c.get("/api/search", params={"q": "thinkpad"}))
    lap = ls[0]
    det = c.get(f"/api/laptops/{lap['slug']}").json()
    ram = det["upgrades"]["ram"][0]["slug"] if det["upgrades"]["ram"] else None
    items = [{"kind": "laptop", "slug": lap["slug"], "upgrades": [ram] if ram else []},
             {"kind": "accessory", "slug": "mouse-wireless", "qty": 1},
             {"kind": "accessory", "slug": "bag-15", "qty": 2}]
    q = c.post("/api/cart/quote", json={"items": items, "shipping_method": "courier", "coupon": "welcome5"}).json()
    print("quote", q["subtotal"], q["bundle_discount"], q["coupon_discount"], q["coupon_message"], q["shipping_cost"], q["total"], q["ok"], q["problems"])
    cust = {"name": "تست مشتری", "phone": "۰۹۱۲۱۱۱۲۲۳۳", "province": "تهران", "city": "تهران", "address": "خیابان آزادی، پلاک ۱۰، واحد ۲", "postal_code": "۱۲۳۴۵۶۷۸۹۰"}
    show("bad postal", c.post("/api/orders", json={"items": items, "shipping_method": "courier", "payment_method": "online", "customer": {**cust, "postal_code": "123"}}))
    r = c.post("/api/orders", json={"items": items, "shipping_method": "courier", "payment_method": "online", "coupon": "WELCOME5", "customer": cust})
    show("order", r)
    code = r.json()["code"]
    print("laptop status now", c.get(f"/api/laptops/{lap['slug']}").json()["laptop"]["status"])
    show("double buy", c.post("/api/orders", json={"items": items[:1], "shipping_method": "pickup", "payment_method": "online", "customer": cust}))
    show("track wrong phone", c.get(f"/api/orders/{code}", params={"phone": "09120000000"}))
    show("pay fail", c.post(f"/api/orders/{code}/pay", json={"phone": "09121112233", "success": False}))
    o = c.post(f"/api/orders/{code}/pay", json={"phone": "09121112233", "success": True}).json()
    print("paid:", o["status"], o["status_label"], [e["status"] for e in o["events"]], len(o["items"]))
    # only online payment is accepted
    for method in ("card", "cod"):
        rejected = c.post("/api/orders", json={"items": [{"kind": "accessory", "slug": "hdmi-cable"}], "shipping_method": "post", "payment_method": method, "customer": cust})
        assert rejected.status_code == 422, rejected.text
        show(f"{method} rejected", rejected)
    assert list(c.get("/api/shop-info").json()["payment_methods"]) == ["online"]
    # unpaid post order (cancelled below -> restock)
    r2 = c.post("/api/orders", json={"items": [{"kind": "accessory", "slug": "hdmi-cable", "qty": 3}], "shipping_method": "post", "payment_method": "online", "customer": cust}).json()
    show("post order", c.get(f"/api/orders/{r2['code']}", params={"phone": "09121112233"}))
    # admin
    show("admin no auth", c.get("/api/admin/dashboard"))
    show("admin bad pw", c.post("/api/admin/login", json={"password": "x"}))
    show("admin login", c.post("/api/admin/login", json={"password": "admin1234"}))
    d = c.get("/api/admin/dashboard").json()
    print("dash", d["revenue_month"], d["orders_today"], d["needs_action"], d["laptops_available"], d["laptops_sold"], len(d["recent_orders"]), len(d["sales_series"]))
    # cancel unpaid order -> restock
    before = [a for a in c.get("/api/accessories").json() if a["slug"] == "hdmi-cable"][0]["stock"]
    show("cancel", c.put(f"/api/admin/orders/{r2['code']}", json={"status": "cancelled", "note": "test"}))
    after = [a for a in c.get("/api/accessories").json() if a["slug"] == "hdmi-cable"][0]["stock"]
    print("hdmi stock", before, "->", after)
    show("ship", c.put(f"/api/admin/orders/{code}", json={"status": "shipped", "tracking_code": "TRK123"}))
    # laptop CRUD + image
    body = {"brand": "Asus", "model": "ExpertBook B9", "serial": "AS99887", "cpu": "Core i7-1165G7", "price": 52000000, "test_report": [{"name": "کیبورد", "status": "ok", "note": ""}]}
    r3 = c.post("/api/admin/laptops", json=body).json(); show("create laptop", c.get(f"/api/admin/laptops/{r3['id']}"))
    buf = io.BytesIO(); Image.new("RGB", (2400, 1600), (90, 80, 200)).save(buf, "JPEG"); buf.seek(0)
    show("upload", c.post(f"/api/admin/laptops/{r3['id']}/images", files=[("files", ("a.jpg", buf, "image/jpeg"))]))
    det2 = c.get(f"/api/laptops/{r3['slug']}").json()["laptop"]
    print("images", det2["images"])
    show("static", c.get(det2["images"][0]))
    show("bad upload", c.post(f"/api/admin/laptops/{r3['id']}/images", files=[("files", ("a.jpg", io.BytesIO(b"notimage"), "image/jpeg"))]))
    show("update laptop", c.put(f"/api/admin/laptops/{r3['id']}", json={**body, "price": 50000000, "published": False}))
    print("hidden from shop:", c.get(f"/api/laptops/{r3['slug']}").status_code)
    show("coupon save", c.post("/api/admin/coupons", json={"code": "yalda", "kind": "percent", "value": 10, "max_discount": 3000000}))
    show("coupons", c.get("/api/admin/coupons"))
    show("reserve", c.post("/api/reservations", json={"slug": ls[2]["slug"], "name": "علی", "phone": "09121234567"}))
    rq = c.get("/api/admin/requests").json()
    show("complete reservation", c.put(f"/api/admin/reservations/{rq['reservations'][0]['id']}", json={"status": "cancelled"}))
    print("laptop back:", c.get(f"/api/laptops/{ls[2]['slug']}").json()["laptop"]["status"])
    show("contact", c.post("/api/contact", json={"name": "رضا", "phone": "09121234567", "message": "سلام، سوال داشتم"}))
    show("logout", c.post("/api/admin/logout"))
    show("after logout", c.get("/api/admin/me"))
