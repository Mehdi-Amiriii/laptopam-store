"""Admin API: login, dashboard, products, orders, coupons and customer requests.

Auth is a random session token in an HttpOnly cookie. Set the password with
the RETECH_ADMIN_PASSWORD environment variable (see README).
"""
import hmac
import io
import json
import os
import secrets
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, Response, UploadFile
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

from . import mailer
from .common import ORDER_STATUS, add_event, cancel_order, now_iso, release_expired, slugify, unique_slug, with_extras
from .db import UPLOAD_DIR, laptops_with_images, row_to_accessory, session
from .orders import order_payload
from .seed import CHECKS, GRADE_NOTES

router = APIRouter(prefix="/api/admin")

ADMIN_PASSWORD = os.environ.get("RETECH_ADMIN_PASSWORD", "admin1234")
COOKIE = "rt_admin"
SESSION_DAYS = 7
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def require_admin(request: Request) -> None:
    token = request.cookies.get(COOKIE, "")
    if not token:
        raise HTTPException(401, "ابتدا وارد پنل مدیریت شوید.")
    with session() as conn:
        row = conn.execute("SELECT expires_at FROM admin_sessions WHERE token = ?", (token,)).fetchone()
    if not row or row["expires_at"] < datetime.now().isoformat():
        raise HTTPException(401, "نشست شما منقضی شده است؛ دوباره وارد شوید.")


# ---------------------------------------------------------------- auth
class LoginRequest(BaseModel):
    password: str


@router.post("/login")
def login(body: LoginRequest, response: Response):
    if not hmac.compare_digest(body.password.encode(), ADMIN_PASSWORD.encode()):
        raise HTTPException(401, "رمز عبور اشتباه است.")
    token = secrets.token_urlsafe(32)
    expires = datetime.now() + timedelta(days=SESSION_DAYS)
    with session() as conn:
        conn.execute("DELETE FROM admin_sessions WHERE expires_at < ?", (datetime.now().isoformat(),))
        conn.execute("INSERT INTO admin_sessions (token, expires_at) VALUES (?, ?)", (token, expires.isoformat()))
    response.set_cookie(COOKIE, token, max_age=SESSION_DAYS * 86400, httponly=True, samesite="lax", path="/")
    return {"ok": True}


@router.post("/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE, "")
    with session() as conn:
        conn.execute("DELETE FROM admin_sessions WHERE token = ?", (token,))
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/me", dependencies=[Depends(require_admin)])
def me():
    return {"ok": True, "default_password": ADMIN_PASSWORD == "admin1234"}


@router.get("/meta", dependencies=[Depends(require_admin)])
def meta():
    with session() as conn:
        categories = [r[0] for r in conn.execute("SELECT DISTINCT category FROM accessories ORDER BY category")]
    return {
        "checks": CHECKS,
        "grade_notes": GRADE_NOTES,
        "order_statuses": ORDER_STATUS,
        "accessory_categories": categories,
        "accessory_icons": ["memory-stick", "hard-drive", "plug", "briefcase", "mouse", "square", "keyboard",
                            "fan", "usb", "cable", "package", "headphones", "monitor", "battery"],
    }


# ---------------------------------------------------------------- dashboard
PAID_STATES = ("processing", "shipped", "delivered")


@router.get("/dashboard", dependencies=[Depends(require_admin)])
def dashboard():
    today = datetime.now().date()
    with session() as conn:
        release_expired(conn)
        marks = ",".join("?" * len(PAID_STATES))
        month_start = today.replace(day=1).isoformat()
        revenue_month = conn.execute(
            f"SELECT COALESCE(SUM(total), 0), COUNT(*) FROM orders WHERE status IN ({marks}) AND created_at >= ?",
            (*PAID_STATES, month_start)).fetchone()
        orders_today = conn.execute("SELECT COUNT(*) FROM orders WHERE date(created_at) = ?",
                                    (today.isoformat(),)).fetchone()[0]
        needs_action = conn.execute(
            "SELECT COUNT(*) FROM orders WHERE status IN ('processing', 'pending_review')").fetchone()[0]
        laptops = conn.execute(
            "SELECT SUM(status = 'available'), SUM(status = 'reserved'), SUM(status = 'sold'), "
            "SUM(CASE WHEN status != 'sold' THEN price ELSE 0 END) FROM laptops WHERE published = 1").fetchone()
        low_stock = [dict(r) for r in conn.execute(
            "SELECT id, name, stock FROM accessories WHERE published = 1 AND stock <= 3 ORDER BY stock LIMIT 6")]
        reservations = conn.execute("SELECT COUNT(*) FROM reservations WHERE status = 'active'").fetchone()[0]
        customers_total = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        open_tickets = conn.execute(
            "SELECT COUNT(*) FROM tickets WHERE status IN ('open', 'customer_reply')").fetchone()[0]
        requests = conn.execute(
            "SELECT (SELECT COUNT(*) FROM tradein_requests WHERE handled = 0) + "
            "(SELECT COUNT(*) FROM contact_messages WHERE handled = 0)").fetchone()[0]
        series = []
        for offset in range(13, -1, -1):
            day = today - timedelta(days=offset)
            amount = conn.execute(
                f"SELECT COALESCE(SUM(total), 0) FROM orders WHERE status IN ({marks}) AND date(created_at) = ?",
                (*PAID_STATES, day.isoformat())).fetchone()[0]
            series.append({"date": day.isoformat(), "amount": amount})
        recent = [order_summary(r) for r in conn.execute("SELECT * FROM orders ORDER BY id DESC LIMIT 8")]
    return {
        "revenue_month": revenue_month[0],
        "paid_orders_month": revenue_month[1],
        "orders_today": orders_today,
        "needs_action": needs_action,
        "laptops_available": laptops[0] or 0,
        "laptops_reserved": laptops[1] or 0,
        "laptops_sold": laptops[2] or 0,
        "stock_value": laptops[3] or 0,
        "active_reservations": reservations,
        "open_requests": requests,
        "customers": customers_total,
        "open_tickets": open_tickets,
        "low_stock": low_stock,
        "sales_series": series,
        "recent_orders": recent,
    }


def order_summary(row) -> dict:
    return {
        "code": row["code"], "status": row["status"], "status_label": ORDER_STATUS.get(row["status"], row["status"]),
        "customer_name": row["customer_name"], "phone": row["phone"], "city": row["city"],
        "total": row["total"], "payment_method": row["payment_method"], "created_at": row["created_at"],
    }


# ---------------------------------------------------------------- laptops
class TestCheck(BaseModel):
    name: str
    status: str = "ok"
    note: str = ""


class LaptopIn(BaseModel):
    serial: str = Field(default="", max_length=40)
    brand: str = Field(min_length=1, max_length=40)
    model: str = Field(min_length=1, max_length=80)
    cpu: str = ""
    cpu_tier: int = Field(default=5, ge=3, le=9)
    cpu_gen: int = Field(default=8, ge=1, le=20)
    cpu_cores: int = Field(default=4, ge=1, le=32)
    ram_gb: int = Field(default=8, ge=1, le=256)
    ram_max_gb: int = Field(default=16, ge=1, le=256)
    storage_gb: int = Field(default=256, ge=0, le=16000)
    storage_type: str = "SSD"
    gpu: str = ""
    gpu_dedicated: bool = False
    screen_inch: float = Field(default=14, ge=7, le=21)
    screen_res: str = "FHD"
    touch: bool = False
    backlit: bool = False
    weight_kg: float = Field(default=1.6, ge=0.5, le=6)
    grade: str = Field(default="B", pattern="^[ABC]$")
    grade_notes: str = ""
    battery_health: int = Field(default=85, ge=0, le=100)
    battery_cycles: int = Field(default=200, ge=0, le=5000)
    test_report: list[TestCheck] = Field(default_factory=list)
    description: str = ""
    price: int = Field(ge=0)
    new_price: int = Field(default=0, ge=0)
    warranty_months: int = Field(default=3, ge=0, le=36)
    color: str = "#2f3238"
    featured: bool = False
    published: bool = True
    status: str = Field(default="available", pattern="^(available|reserved|sold)$")


LAPTOP_FIELDS = [f for f in LaptopIn.model_fields]


def laptop_values(body: LaptopIn) -> list:
    data = body.model_dump()
    data["test_report"] = json.dumps(data["test_report"], ensure_ascii=False)
    data["grade_notes"] = data["grade_notes"] or GRADE_NOTES[data["grade"]]
    return [data[f] for f in LAPTOP_FIELDS]


@router.get("/laptops", dependencies=[Depends(require_admin)])
def admin_laptops(status: str | None = None, q: str | None = None):
    where, params = ["1=1"], []
    if status:
        where.append("status = ?")
        params.append(status)
    if q:
        where.append("(brand || ' ' || model || ' ' || serial) LIKE ?")
        params.append(f"%{q}%")
    with session() as conn:
        release_expired(conn)
        rows = conn.execute(f"SELECT * FROM laptops WHERE {' AND '.join(where)} ORDER BY id DESC", params).fetchall()
        return laptops_with_images(conn, rows)


@router.get("/laptops/{laptop_id}", dependencies=[Depends(require_admin)])
def admin_laptop(laptop_id: int):
    with session() as conn:
        row = conn.execute("SELECT * FROM laptops WHERE id = ?", (laptop_id,)).fetchone()
        if not row:
            raise HTTPException(404, "پیدا نشد.")
        laptop = with_extras(laptops_with_images(conn, [row])[0])
        laptop["image_rows"] = [dict(r) for r in conn.execute(
            "SELECT id, path, sort_order FROM laptop_images WHERE laptop_id = ? ORDER BY sort_order, id", (laptop_id,))]
        for image in laptop["image_rows"]:
            image["url"] = f"/uploads/{image['path']}"
        return laptop


@router.post("/laptops", dependencies=[Depends(require_admin)])
def create_laptop(body: LaptopIn):
    with session() as conn:
        slug = unique_slug(conn, "laptops", slugify(body.brand, body.model, body.serial[-4:]))
        marks = ",".join("?" * (len(LAPTOP_FIELDS) + 1))
        cur = conn.execute(f"INSERT INTO laptops (slug, {', '.join(LAPTOP_FIELDS)}) VALUES ({marks})",
                           [slug] + laptop_values(body))
        return {"id": cur.lastrowid, "slug": slug}


@router.put("/laptops/{laptop_id}", dependencies=[Depends(require_admin)])
def update_laptop(laptop_id: int, body: LaptopIn):
    with session() as conn:
        if not conn.execute("SELECT 1 FROM laptops WHERE id = ?", (laptop_id,)).fetchone():
            raise HTTPException(404, "پیدا نشد.")
        sets = ", ".join(f"{f} = ?" for f in LAPTOP_FIELDS)
        conn.execute(f"UPDATE laptops SET {sets} WHERE id = ?", laptop_values(body) + [laptop_id])
        if body.status == "available":
            conn.execute("UPDATE laptops SET reserved_until = NULL WHERE id = ?", (laptop_id,))
            conn.execute("UPDATE reservations SET status = 'cancelled' WHERE laptop_id = ? AND status = 'active'",
                         (laptop_id,))
        return {"ok": True}


@router.delete("/laptops/{laptop_id}", dependencies=[Depends(require_admin)])
def delete_laptop(laptop_id: int):
    with session() as conn:
        in_orders = conn.execute("SELECT 1 FROM order_items WHERE kind = 'laptop' AND ref_id = ?",
                                 (laptop_id,)).fetchone()
        if in_orders:
            conn.execute("UPDATE laptops SET published = 0 WHERE id = ?", (laptop_id,))
            return {"ok": True, "archived": True}
        for row in conn.execute("SELECT path FROM laptop_images WHERE laptop_id = ?", (laptop_id,)):
            (UPLOAD_DIR / row["path"]).unlink(missing_ok=True)
        conn.execute("DELETE FROM laptops WHERE id = ?", (laptop_id,))
        return {"ok": True, "archived": False}


async def save_image(upload: UploadFile, folder: str) -> str:
    data = await upload.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.")
    try:
        image = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
    except Exception:
        raise HTTPException(422, "فایل انتخابی تصویر معتبر نیست.")
    image = image.convert("RGB")
    image.thumbnail((1800, 1800))
    rel = f"{folder}/{uuid.uuid4().hex}.webp"
    target = UPLOAD_DIR / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, "WEBP", quality=84, method=5)
    return rel


@router.post("/laptops/{laptop_id}/images", dependencies=[Depends(require_admin)])
async def upload_laptop_images(laptop_id: int, files: list[UploadFile] = File(...)):
    with session() as conn:
        if not conn.execute("SELECT 1 FROM laptops WHERE id = ?", (laptop_id,)).fetchone():
            raise HTTPException(404, "پیدا نشد.")
        start = conn.execute("SELECT COALESCE(MAX(sort_order), -1) + 1 FROM laptop_images WHERE laptop_id = ?",
                             (laptop_id,)).fetchone()[0]
    saved = []
    for offset, upload in enumerate(files[:12]):
        saved.append((await save_image(upload, "laptops"), start + offset))
    with session() as conn:
        for path, order in saved:
            conn.execute("INSERT INTO laptop_images (laptop_id, path, sort_order) VALUES (?,?,?)",
                         (laptop_id, path, order))
    return {"uploaded": len(saved)}


class ImageOrder(BaseModel):
    ids: list[int]


@router.put("/laptops/{laptop_id}/images/order", dependencies=[Depends(require_admin)])
def reorder_images(laptop_id: int, body: ImageOrder):
    with session() as conn:
        for index, image_id in enumerate(body.ids):
            conn.execute("UPDATE laptop_images SET sort_order = ? WHERE id = ? AND laptop_id = ?",
                         (index, image_id, laptop_id))
    return {"ok": True}


@router.delete("/images/{image_id}", dependencies=[Depends(require_admin)])
def delete_image(image_id: int):
    with session() as conn:
        row = conn.execute("SELECT path FROM laptop_images WHERE id = ?", (image_id,)).fetchone()
        if row:
            (UPLOAD_DIR / row["path"]).unlink(missing_ok=True)
            conn.execute("DELETE FROM laptop_images WHERE id = ?", (image_id,))
    return {"ok": True}


# ---------------------------------------------------------------- accessories
class AccessoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=40)
    description: str = ""
    price: int = Field(ge=0)
    old_price: int = Field(default=0, ge=0)
    stock: int = Field(default=0, ge=0)
    compatible: list[str] = Field(default_factory=lambda: ["*"])
    icon: str = "package"
    upgrade_kind: str = Field(default="", pattern="^(|ram|ssd)$")
    published: bool = True


ACC_FIELDS = [f for f in AccessoryIn.model_fields]


def accessory_values(body: AccessoryIn) -> list:
    data = body.model_dump()
    data["compatible"] = json.dumps(data["compatible"] or ["*"])
    return [data[f] for f in ACC_FIELDS]


@router.get("/accessories", dependencies=[Depends(require_admin)])
def admin_accessories():
    with session() as conn:
        return [row_to_accessory(r) for r in conn.execute("SELECT * FROM accessories ORDER BY category, name")]


@router.post("/accessories", dependencies=[Depends(require_admin)])
def create_accessory(body: AccessoryIn):
    with session() as conn:
        slug = unique_slug(conn, "accessories", slugify(body.name))
        marks = ",".join("?" * (len(ACC_FIELDS) + 1))
        cur = conn.execute(f"INSERT INTO accessories (slug, {', '.join(ACC_FIELDS)}) VALUES ({marks})",
                           [slug] + accessory_values(body))
        return {"id": cur.lastrowid, "slug": slug}


@router.put("/accessories/{accessory_id}", dependencies=[Depends(require_admin)])
def update_accessory(accessory_id: int, body: AccessoryIn):
    with session() as conn:
        sets = ", ".join(f"{f} = ?" for f in ACC_FIELDS)
        if not conn.execute(f"UPDATE accessories SET {sets} WHERE id = ?",
                            accessory_values(body) + [accessory_id]).rowcount:
            raise HTTPException(404, "پیدا نشد.")
        return {"ok": True}


@router.delete("/accessories/{accessory_id}", dependencies=[Depends(require_admin)])
def delete_accessory(accessory_id: int):
    with session() as conn:
        used = conn.execute("SELECT 1 FROM order_items WHERE kind != 'laptop' AND ref_id = ?",
                            (accessory_id,)).fetchone()
        if used:
            conn.execute("UPDATE accessories SET published = 0 WHERE id = ?", (accessory_id,))
            return {"ok": True, "archived": True}
        row = conn.execute("SELECT image FROM accessories WHERE id = ?", (accessory_id,)).fetchone()
        if row and row["image"]:
            (UPLOAD_DIR / row["image"]).unlink(missing_ok=True)
        conn.execute("DELETE FROM accessories WHERE id = ?", (accessory_id,))
        return {"ok": True, "archived": False}


@router.post("/accessories/{accessory_id}/image", dependencies=[Depends(require_admin)])
async def upload_accessory_image(accessory_id: int, file: UploadFile = File(...)):
    path = await save_image(file, "accessories")
    with session() as conn:
        row = conn.execute("SELECT image FROM accessories WHERE id = ?", (accessory_id,)).fetchone()
        if not row:
            (UPLOAD_DIR / path).unlink(missing_ok=True)
            raise HTTPException(404, "پیدا نشد.")
        if row["image"]:
            (UPLOAD_DIR / row["image"]).unlink(missing_ok=True)
        conn.execute("UPDATE accessories SET image = ? WHERE id = ?", (path, accessory_id))
    return {"ok": True, "url": f"/uploads/{path}"}


# ---------------------------------------------------------------- orders
@router.get("/orders", dependencies=[Depends(require_admin)])
def admin_orders(status: str | None = None, q: str | None = None):
    where, params = ["1=1"], []
    if status:
        where.append("status = ?")
        params.append(status)
    if q:
        where.append("(code || ' ' || customer_name || ' ' || phone) LIKE ?")
        params.append(f"%{q.strip()}%")
    with session() as conn:
        release_expired(conn)
        rows = conn.execute(f"SELECT * FROM orders WHERE {' AND '.join(where)} ORDER BY id DESC LIMIT 300", params)
        orders = [order_summary(r) for r in rows]
        counts = {r[0]: r[1] for r in conn.execute("SELECT status, COUNT(*) FROM orders GROUP BY status")}
    return {"orders": orders, "counts": counts}


@router.get("/orders/{code}", dependencies=[Depends(require_admin)])
def admin_order(code: str):
    with session() as conn:
        row = conn.execute("SELECT * FROM orders WHERE code = ?", (code,)).fetchone()
        if not row:
            raise HTTPException(404, "پیدا نشد.")
        return order_payload(conn, row)


class OrderUpdate(BaseModel):
    status: str
    note: str = ""
    tracking_code: str = ""
    admin_note: str | None = None


STATUS_EMAILS = {
    "processing": "سفارش شما تأیید شد و در حال آماده‌سازی است.",
    "shipped": "سفارش شما ارسال شد.",
    "delivered": "سفارش شما تحویل شد. از خریدتان متشکریم!",
    "cancelled": "سفارش شما لغو شد.",
    "payment_failed": "پرداخت سفارش شما تأیید نشد؛ لطفاً با پشتیبانی تماس بگیرید.",
}


@router.put("/orders/{code}", dependencies=[Depends(require_admin)])
def update_order(code: str, body: OrderUpdate, background: BackgroundTasks):
    if body.status not in ORDER_STATUS:
        raise HTTPException(422, "وضعیت نامعتبر است.")
    with session() as conn:
        row = conn.execute("SELECT * FROM orders WHERE code = ?", (code,)).fetchone()
        if not row:
            raise HTTPException(404, "پیدا نشد.")
        if row["status"] == "cancelled" and body.status != "cancelled":
            raise HTTPException(409, "سفارش لغوشده قابل بازگشت نیست؛ کالاها دوباره به فروش گذاشته شده‌اند.")
        if body.admin_note is not None:
            conn.execute("UPDATE orders SET admin_note = ? WHERE id = ?", (body.admin_note, row["id"]))
        if body.tracking_code:
            conn.execute("UPDATE orders SET tracking_code = ? WHERE id = ?", (body.tracking_code.strip(), row["id"]))
        if body.status != row["status"]:
            if body.status == "cancelled":
                cancel_order(conn, row["id"], body.note or "لغو توسط مدیر")
            else:
                paid_at = row["paid_at"] or (now_iso() if body.status in PAID_STATES else None)
                conn.execute("UPDATE orders SET status = ?, paid_at = ?, updated_at = ? WHERE id = ?",
                             (body.status, paid_at, now_iso(), row["id"]))
                note = body.note
                if body.status == "shipped" and body.tracking_code:
                    note = (note + " — " if note else "") + f"کد رهگیری مرسوله: {body.tracking_code.strip()}"
                add_event(conn, row["id"], body.status, note)
        payload = order_payload(conn, conn.execute("SELECT * FROM orders WHERE id = ?", (row["id"],)).fetchone())
        if body.status != row["status"] and body.status in STATUS_EMAILS:
            background.add_task(mailer.order_email, payload, STATUS_EMAILS[body.status], body.note)
        return payload


@router.get("/customers", dependencies=[Depends(require_admin)])
def customers(q: str | None = None):
    where, params = "1=1", []
    if q:
        where = "(u.username || ' ' || u.email || ' ' || u.full_name || ' ' || u.phone) LIKE ?"
        params.append(f"%{q.strip()}%")
    with session() as conn:
        rows = conn.execute(
            f"""SELECT u.id, u.username, u.email, u.full_name, u.phone, u.email_verified, u.active, u.created_at,
                       u.last_login_at, COUNT(o.id) AS orders,
                       COALESCE(SUM(CASE WHEN o.status IN ('processing','shipped','delivered') THEN o.total END), 0) AS spent
                FROM users u LEFT JOIN orders o ON o.user_id = u.id
                WHERE {where} GROUP BY u.id ORDER BY u.id DESC LIMIT 500""", params)
        return [dict(r) for r in rows]


class CustomerUpdate(BaseModel):
    active: bool


@router.put("/customers/{user_id}", dependencies=[Depends(require_admin)])
def update_customer(user_id: int, body: CustomerUpdate):
    with session() as conn:
        conn.execute("UPDATE users SET active = ? WHERE id = ?", (int(body.active), user_id))
        if not body.active:
            conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user_id,))
    return {"ok": True}


# ---------------------------------------------------------------- coupons
class CouponIn(BaseModel):
    code: str = Field(min_length=3, max_length=30, pattern="^[A-Za-z0-9_-]+$")
    kind: str = Field(default="percent", pattern="^(percent|fixed)$")
    value: int = Field(gt=0)
    min_total: int = Field(default=0, ge=0)
    max_discount: int = Field(default=0, ge=0)
    max_uses: int = Field(default=0, ge=0)
    expires_at: str | None = None
    active: bool = True


@router.get("/coupons", dependencies=[Depends(require_admin)])
def coupons():
    with session() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM coupons ORDER BY active DESC, code")]


@router.post("/coupons", dependencies=[Depends(require_admin)])
def save_coupon(body: CouponIn):
    if body.kind == "percent" and body.value > 100:
        raise HTTPException(422, "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد.")
    with session() as conn:
        conn.execute(
            """INSERT INTO coupons (code, kind, value, min_total, max_discount, max_uses, expires_at, active)
               VALUES (?,?,?,?,?,?,?,?)
               ON CONFLICT(code) DO UPDATE SET kind=excluded.kind, value=excluded.value,
                 min_total=excluded.min_total, max_discount=excluded.max_discount, max_uses=excluded.max_uses,
                 expires_at=excluded.expires_at, active=excluded.active""",
            (body.code.upper(), body.kind, body.value, body.min_total, body.max_discount, body.max_uses,
             body.expires_at or None, int(body.active)),
        )
    return {"ok": True}


@router.delete("/coupons/{code}", dependencies=[Depends(require_admin)])
def delete_coupon(code: str):
    with session() as conn:
        conn.execute("DELETE FROM coupons WHERE code = ?", (code.upper(),))
    return {"ok": True}


# ---------------------------------------------------------------- requests
@router.get("/requests", dependencies=[Depends(require_admin)])
def customer_requests():
    with session() as conn:
        release_expired(conn)
        reservations = [dict(r) for r in conn.execute(
            """SELECT r.id, r.name, r.phone, r.status, r.created_at, r.expires_at,
                      l.id AS laptop_id, l.brand || ' ' || l.model AS laptop, l.serial, l.price
               FROM reservations r JOIN laptops l ON l.id = r.laptop_id ORDER BY r.id DESC LIMIT 200""")]
        tradeins = [dict(r) | {"details": json.loads(r["details"])} for r in conn.execute(
            "SELECT * FROM tradein_requests ORDER BY id DESC LIMIT 200")]
        messages = [dict(r) for r in conn.execute("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 200")]
    return {"reservations": reservations, "tradeins": tradeins, "messages": messages}


class ReservationUpdate(BaseModel):
    status: str = Field(pattern="^(completed|cancelled)$")


@router.put("/reservations/{reservation_id}", dependencies=[Depends(require_admin)])
def update_reservation(reservation_id: int, body: ReservationUpdate):
    with session() as conn:
        row = conn.execute("SELECT laptop_id, status FROM reservations WHERE id = ?", (reservation_id,)).fetchone()
        if not row:
            raise HTTPException(404, "پیدا نشد.")
        conn.execute("UPDATE reservations SET status = ? WHERE id = ?", (body.status, reservation_id))
        new_status = "sold" if body.status == "completed" else "available"
        conn.execute("UPDATE laptops SET status = ?, reserved_until = NULL WHERE id = ? AND status = 'reserved'",
                     (new_status, row["laptop_id"]))
    return {"ok": True}


@router.put("/requests/{kind}/{request_id}/handled", dependencies=[Depends(require_admin)])
def mark_handled(kind: str, request_id: int):
    table = {"tradein": "tradein_requests", "message": "contact_messages"}.get(kind)
    if not table:
        raise HTTPException(404, "نوع درخواست نامعتبر است.")
    with session() as conn:
        conn.execute(f"UPDATE {table} SET handled = 1 WHERE id = ?", (request_id,))
    return {"ok": True}
