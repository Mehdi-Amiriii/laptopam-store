"""Small helpers shared by the routers."""
import re
import secrets
from datetime import datetime, timedelta

from fastapi import HTTPException

from . import scoring

PHONE_RE = re.compile(r"^(\+98|0)?9\d{9}$")
FA_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")

ORDER_STATUS = {
    "pending_payment": "در انتظار پرداخت",
    "payment_failed": "پرداخت ناموفق",
    "pending_review": "در انتظار تأیید پرداخت",
    "processing": "در حال آماده‌سازی",
    "shipped": "ارسال شد",
    "delivered": "تحویل شد",
    "cancelled": "لغو شد",
}
# Orders still holding stock but not yet paid are auto-cancelled after this.
UNPAID_ORDER_TTL = timedelta(hours=2)


def now_iso() -> str:
    return datetime.now().isoformat(sep=" ", timespec="seconds")


def normalize_phone(phone: str) -> str:
    digits = re.sub(r"[\s\-]", "", (phone or "").translate(FA_DIGITS))
    if not PHONE_RE.match(digits):
        raise HTTPException(422, "شماره موبایل معتبر نیست.")
    return "0" + digits[-10:]


def to_ascii_digits(text: str) -> str:
    return (text or "").translate(FA_DIGITS)


def slugify(*parts: str) -> str:
    text = "-".join(p for p in parts if p).lower()
    text = re.sub(r"[^a-z0-9\u0600-\u06ff]+", "-", text)
    return text.strip("-") or secrets.token_hex(4)


def unique_slug(conn, table: str, base: str, exclude_id: int | None = None) -> str:
    slug = base
    counter = 2
    while True:
        row = conn.execute(f"SELECT id FROM {table} WHERE slug = ?", (slug,)).fetchone()
        if not row or row["id"] == exclude_id:
            return slug
        slug = f"{base}-{counter}"
        counter += 1


def with_extras(laptop: dict) -> dict:
    scores = scoring.capability_scores(laptop)
    laptop["scores"] = scores
    laptop["score_labels"] = {k: scoring.score_label(v) for k, v in scores.items()}
    laptop["saving_percent"] = (
        round(100 * (1 - laptop["price"] / laptop["new_price"])) if laptop["new_price"] else 0
    )
    return laptop


def release_expired(conn) -> None:
    """Housekeeping run on reads: expire 24h reservations and cancel unpaid
    orders that have been holding stock for too long."""
    now = datetime.now()
    expired = conn.execute(
        "SELECT r.id, r.laptop_id FROM reservations r WHERE r.status = 'active' AND r.expires_at < ?",
        (now.isoformat(),),
    ).fetchall()
    for row in expired:
        conn.execute("UPDATE reservations SET status = 'cancelled' WHERE id = ?", (row["id"],))
        conn.execute(
            "UPDATE laptops SET status = 'available', reserved_until = NULL WHERE id = ? AND status = 'reserved'",
            (row["laptop_id"],),
        )

    cutoff = (now - UNPAID_ORDER_TTL).isoformat(sep=" ", timespec="seconds")
    stale = conn.execute(
        "SELECT id FROM orders WHERE status IN ('pending_payment', 'payment_failed') AND created_at < ?",
        (cutoff,),
    ).fetchall()
    for row in stale:
        cancel_order(conn, row["id"], "لغو خودکار به دلیل عدم پرداخت")


def add_event(conn, order_id: int, status: str, note: str = "") -> None:
    conn.execute("INSERT INTO order_events (order_id, status, note) VALUES (?, ?, ?)", (order_id, status, note))


def cancel_order(conn, order_id: int, note: str = "") -> None:
    """Cancel an order and put its items back on sale."""
    order = conn.execute("SELECT status FROM orders WHERE id = ?", (order_id,)).fetchone()
    if not order or order["status"] == "cancelled":
        return
    for item in conn.execute("SELECT kind, ref_id, qty FROM order_items WHERE order_id = ?", (order_id,)):
        if item["kind"] == "laptop":
            conn.execute("UPDATE laptops SET status = 'available' WHERE id = ? AND status = 'sold'", (item["ref_id"],))
        else:
            conn.execute("UPDATE accessories SET stock = stock + ? WHERE id = ?", (item["qty"], item["ref_id"]))
    conn.execute("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?", (now_iso(), order_id))
    add_event(conn, order_id, "cancelled", note)
