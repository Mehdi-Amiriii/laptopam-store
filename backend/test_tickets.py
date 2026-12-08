"""Support-ticket flow on a throwaway data dir: python test_tickets.py"""
import glob
import io
import os
import tempfile

tmp = tempfile.mkdtemp()
os.environ["RETECH_DATA_DIR"] = tmp
os.environ["SMTP_HOST"] = ""
os.environ["RETECH_ADMIN_EMAIL"] = "owner@example.com"

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

from app import settings  # noqa: E402
from app.main import app  # noqa: E402

settings.ADMIN_EMAIL = "owner@example.com"


def png_bytes() -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (40, 30), (120, 80, 200)).save(buffer, "PNG")
    return buffer.getvalue()


def check(label: str, response, expected: int = 200):
    assert response.status_code == expected, f"{label}: {response.status_code} {response.text[:200]}"
    print(f"ok  {label} -> {response.status_code}")
    return response.json()


with TestClient(app) as customer, TestClient(app) as admin, TestClient(app) as other:
    check("anon list", customer.get("/api/tickets"), 401)
    check("register", customer.post("/api/auth/register", json={
        "username": "sara_k", "email": "sara@gmail.com", "password": "abcd1234", "full_name": "سارا کریمی"}))
    check("register other", other.post("/api/auth/register", json={
        "username": "reza_m", "email": "reza@gmail.com", "password": "abcd1234"}))

    meta = check("meta", customer.get("/api/tickets/meta"))
    assert "technical" in meta["categories"]

    check("too short", customer.post("/api/tickets", data={"subject": "سلام", "body": "hi"}), 422)
    check("foreign order", customer.post("/api/tickets", data={
        "subject": "سفارش", "body": "سفارشم کجاست؟", "order_code": "RT-NOPE"}), 422)
    check("4 files", customer.post("/api/tickets", data={"subject": "عکس", "body": "چند عکس از دستگاه"},
                                   files=[("files", (f"{i}.png", png_bytes(), "image/png")) for i in range(4)]), 422)
    check("not image", customer.post("/api/tickets", data={"subject": "فایل", "body": "این فایل متنی است"},
                                     files=[("files", ("a.png", b"not an image", "image/png"))]), 422)

    created = check("create", customer.post(
        "/api/tickets",
        data={"subject": "صدای فن لپ‌تاپ", "body": "از دیروز فن صدای زیادی می‌دهد.", "category": "technical"},
        files=[("files", ("fan.png", png_bytes(), "image/png"))]))
    code = created["code"]
    assert code.startswith("T-")

    listing = check("list", customer.get("/api/tickets"))
    assert listing["tickets"][0]["status"] == "open" and listing["unread"] == 0
    detail = check("detail", customer.get(f"/api/tickets/{code}"))
    assert len(detail["messages"]) == 1 and detail["messages"][0]["attachments"][0].endswith(".webp")
    attachment = detail["messages"][0]["attachments"][0]
    assert customer.get(attachment).status_code == 200

    check("other user cannot see", other.get(f"/api/tickets/{code}"), 404)
    check("other user cannot reply", other.post(f"/api/tickets/{code}/messages", data={"body": "سلام سلام"}), 404)

    # admin side
    check("admin anon", admin.get("/api/admin/tickets"), 401)
    check("admin login", admin.post("/api/admin/login", json={"password": "admin1234"}))
    board = check("admin list", admin.get("/api/admin/tickets?status=waiting"))
    assert board["waiting"] == 1 and board["tickets"][0]["unread"] == 1
    assert check("dashboard", admin.get("/api/admin/dashboard"))["open_tickets"] == 1
    view = check("admin detail", admin.get(f"/api/admin/tickets/{code}"))
    assert view["customer"]["username"] == "sara_k"
    assert check("admin list after read", admin.get("/api/admin/tickets"))["tickets"][0]["unread"] == 0
    check("admin search", admin.get("/api/admin/tickets", params={"q": "فن"}))
    check("admin reply", admin.post(f"/api/admin/tickets/{code}/messages",
                                    data={"body": "لطفاً دستگاه را برای سرویس رایگان بیاورید."}))

    listing = check("list after reply", customer.get("/api/tickets"))
    assert listing["tickets"][0]["status"] == "answered" and listing["unread"] == 1
    assert check("unread", customer.get("/api/tickets/unread"))["unread"] == 1
    check("detail marks read", customer.get(f"/api/tickets/{code}"))
    assert check("unread after", customer.get("/api/tickets/unread"))["unread"] == 0

    check("customer reply", customer.post(f"/api/tickets/{code}/messages", data={"body": "ممنون، فردا می‌آورم."}))
    assert check("status", customer.get(f"/api/tickets/{code}"))["status"] == "customer_reply"
    check("close", customer.post(f"/api/tickets/{code}/close"))
    assert check("closed", customer.get(f"/api/tickets/{code}"))["status"] == "closed"
    check("reopen by reply", customer.post(f"/api/tickets/{code}/messages", data={"body": "یک سؤال دیگر هم داشتم."}))
    assert check("reopened", customer.get(f"/api/tickets/{code}"))["status"] == "customer_reply"
    check("admin set status", admin.put(f"/api/admin/tickets/{code}", json={"status": "closed"}))
    check("admin bad status", admin.put(f"/api/admin/tickets/{code}", json={"status": "weird"}), 422)

    for index in range(5):
        check(f"open #{index + 1}", customer.post("/api/tickets", data={"subject": f"سؤال {index}", "body": "متن آزمایشی تیکت"}))
    check("open limit", customer.post("/api/tickets", data={"subject": "سؤال ۶", "body": "متن آزمایشی تیکت"}), 429)

mails = sorted(glob.glob(os.path.join(tmp, "outbox", "*.html")))
texts = [open(path, encoding="utf-8").read() for path in mails]
assert any(f"/support/{code}" in t for t in texts), "customer reply email missing"
assert any(f"/admin/tickets/{code}" in t for t in texts), "admin notification missing"
print(f"\nALL TICKET TESTS PASSED ({len(mails)} emails in outbox)")
