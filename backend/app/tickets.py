"""Support tickets: logged-in customers open tickets (optionally about an order,
with up to 3 screenshots); the admin answers from the panel. Both sides get
email notifications and unread counters.
"""
import json
import secrets

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel

from . import mailer
from .admin import require_admin, save_image
from .auth import require_user
from .common import now_iso
from .db import image_url, session

router = APIRouter(prefix="/api")

CATEGORIES = {
    "order": "پیگیری سفارش",
    "technical": "مشکل فنی دستگاه",
    "warranty": "گارانتی و خدمات",
    "pre_sale": "مشاوره‌ی خرید",
    "payment": "پرداخت و مالی",
    "other": "سایر",
}
STATUS = mailer.TICKET_STATUS
MAX_OPEN_TICKETS = 5
MAX_FILES = 3
BODY_MIN, BODY_MAX = 5, 4000


# ---------------------------------------------------------------- helpers
def new_code(conn) -> str:
    while True:
        code = "T-" + "".join(secrets.choice("23456789ABCDEFGHJKLMNPQRSTUVWXYZ") for _ in range(6))
        if not conn.execute("SELECT 1 FROM tickets WHERE code = ?", (code,)).fetchone():
            return code


def clean_body(body: str) -> str:
    text = (body or "").strip()
    if len(text) < BODY_MIN:
        raise HTTPException(422, "متن پیام خیلی کوتاه است.")
    if len(text) > BODY_MAX:
        raise HTTPException(422, f"متن پیام حداکثر {BODY_MAX} کاراکتر است.")
    return text


async def save_attachments(files: list[UploadFile] | None) -> list[str]:
    uploads = [f for f in (files or []) if f and f.filename]
    if len(uploads) > MAX_FILES:
        raise HTTPException(422, f"حداکثر {MAX_FILES} تصویر می‌توانید پیوست کنید.")
    return [await save_image(upload, "tickets") for upload in uploads]


def ticket_summary(row, unread: int = 0) -> dict:
    return {
        "code": row["code"],
        "subject": row["subject"],
        "category": row["category"],
        "category_label": CATEGORIES.get(row["category"], row["category"]),
        "order_code": row["order_code"],
        "status": row["status"],
        "status_label": STATUS.get(row["status"], row["status"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "unread": unread,
    }


def messages_for(conn, ticket_id: int) -> list[dict]:
    rows = conn.execute("SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY id", (ticket_id,))
    return [{
        "id": r["id"],
        "sender": r["sender"],
        "body": r["body"],
        "attachments": [image_url(p) for p in json.loads(r["attachments"] or "[]")],
        "created_at": r["created_at"],
    } for r in rows]


def add_message(conn, ticket_id: int, sender: str, body: str, attachments: list[str]) -> None:
    conn.execute(
        "INSERT INTO ticket_messages (ticket_id, sender, body, attachments, read_by_user, read_by_admin, created_at) "
        "VALUES (?,?,?,?,?,?,?)",
        (ticket_id, sender, body, json.dumps(attachments), int(sender == "user"), int(sender == "admin"), now_iso()),
    )


def user_ticket(conn, code: str, user_id: int):
    row = conn.execute("SELECT * FROM tickets WHERE code = ? AND user_id = ?",
                       (code.strip().upper(), user_id)).fetchone()
    if not row:
        raise HTTPException(404, "تیکت پیدا نشد.")
    return row


# ---------------------------------------------------------------- customer side
@router.get("/tickets/meta")
def meta():
    return {"categories": CATEGORIES, "statuses": STATUS, "max_files": MAX_FILES, "max_open": MAX_OPEN_TICKETS}


@router.get("/tickets")
def my_tickets(user: dict = Depends(require_user)):
    with session() as conn:
        rows = conn.execute(
            """SELECT t.*, (SELECT COUNT(*) FROM ticket_messages m
                            WHERE m.ticket_id = t.id AND m.sender = 'admin' AND m.read_by_user = 0) AS unread
               FROM tickets t WHERE t.user_id = ? ORDER BY t.updated_at DESC, t.id DESC""",
            (user["id"],)).fetchall()
    tickets = [ticket_summary(r, r["unread"]) for r in rows]
    return {"tickets": tickets, "unread": sum(t["unread"] for t in tickets)}


@router.get("/tickets/unread")
def my_unread(user: dict = Depends(require_user)):
    with session() as conn:
        count = conn.execute(
            """SELECT COUNT(*) FROM ticket_messages m JOIN tickets t ON t.id = m.ticket_id
               WHERE t.user_id = ? AND m.sender = 'admin' AND m.read_by_user = 0""", (user["id"],)).fetchone()[0]
    return {"unread": count}


@router.post("/tickets")
async def create_ticket(
    background: BackgroundTasks,
    subject: str = Form(...),
    body: str = Form(...),
    category: str = Form("other"),
    order_code: str = Form(""),
    files: list[UploadFile] | None = File(None),
    user: dict = Depends(require_user),
):
    subject = subject.strip()
    if not 3 <= len(subject) <= 120:
        raise HTTPException(422, "موضوع تیکت باید بین ۳ تا ۱۲۰ کاراکتر باشد.")
    text = clean_body(body)
    if category not in CATEGORIES:
        category = "other"
    order_code = order_code.strip().upper()
    with session() as conn:
        open_count = conn.execute("SELECT COUNT(*) FROM tickets WHERE user_id = ? AND status != 'closed'",
                                  (user["id"],)).fetchone()[0]
        if open_count >= MAX_OPEN_TICKETS:
            raise HTTPException(429, f"شما {MAX_OPEN_TICKETS} تیکت باز دارید؛ لطفاً تا پاسخ آن‌ها صبر کنید یا یکی را ببندید.")
        if order_code and not conn.execute("SELECT 1 FROM orders WHERE code = ? AND user_id = ?",
                                           (order_code, user["id"])).fetchone():
            raise HTTPException(422, "این کد سفارش در حساب شما پیدا نشد.")
    attachments = await save_attachments(files)
    with session() as conn:
        code = new_code(conn)
        now = now_iso()
        cur = conn.execute(
            "INSERT INTO tickets (code, user_id, subject, category, order_code, status, created_at, updated_at) "
            "VALUES (?,?,?,?,?, 'open', ?, ?)",
            (code, user["id"], subject, category, order_code, now, now))
        add_message(conn, cur.lastrowid, "user", text, attachments)
    background.add_task(mailer.ticket_admin_email, code, subject, user["username"], text, True)
    return {"code": code}


@router.get("/tickets/{code}")
def my_ticket(code: str, user: dict = Depends(require_user)):
    with session() as conn:
        row = user_ticket(conn, code, user["id"])
        conn.execute("UPDATE ticket_messages SET read_by_user = 1 WHERE ticket_id = ? AND sender = 'admin'", (row["id"],))
        return {**ticket_summary(row), "messages": messages_for(conn, row["id"])}


@router.post("/tickets/{code}/messages")
async def reply_ticket(
    code: str,
    background: BackgroundTasks,
    body: str = Form(...),
    files: list[UploadFile] | None = File(None),
    user: dict = Depends(require_user),
):
    text = clean_body(body)
    with session() as conn:
        row = user_ticket(conn, code, user["id"])
    attachments = await save_attachments(files)
    with session() as conn:
        add_message(conn, row["id"], "user", text, attachments)
        conn.execute("UPDATE tickets SET status = 'customer_reply', updated_at = ? WHERE id = ?", (now_iso(), row["id"]))
    background.add_task(mailer.ticket_admin_email, row["code"], row["subject"], user["username"], text, False)
    return {"ok": True}


@router.post("/tickets/{code}/close")
def close_ticket(code: str, user: dict = Depends(require_user)):
    with session() as conn:
        row = user_ticket(conn, code, user["id"])
        conn.execute("UPDATE tickets SET status = 'closed', updated_at = ? WHERE id = ?", (now_iso(), row["id"]))
    return {"ok": True}


# ---------------------------------------------------------------- admin side
def open_ticket_count(conn) -> int:
    """Tickets waiting for the shop (new or customer replied)."""
    return conn.execute("SELECT COUNT(*) FROM tickets WHERE status IN ('open', 'customer_reply')").fetchone()[0]


@router.get("/admin/tickets", dependencies=[Depends(require_admin)])
def admin_tickets(status: str | None = None, q: str | None = Query(None, max_length=60)):
    sql = """SELECT t.*, u.username, u.full_name, u.email,
                    (SELECT COUNT(*) FROM ticket_messages m
                     WHERE m.ticket_id = t.id AND m.sender = 'user' AND m.read_by_admin = 0) AS unread
             FROM tickets t JOIN users u ON u.id = t.user_id WHERE 1 = 1"""
    params: list = []
    if status == "waiting":
        sql += " AND t.status IN ('open', 'customer_reply')"
    elif status in STATUS:
        sql += " AND t.status = ?"
        params.append(status)
    if q:
        like = f"%{q.strip()}%"
        sql += " AND (t.code LIKE ? OR t.subject LIKE ? OR u.username LIKE ? OR u.full_name LIKE ? OR t.order_code LIKE ?)"
        params += [like] * 5
    sql += " ORDER BY CASE WHEN t.status IN ('open', 'customer_reply') THEN 0 ELSE 1 END, t.updated_at DESC LIMIT 300"
    with session() as conn:
        rows = conn.execute(sql, params).fetchall()
        counts = {key: 0 for key in STATUS}
        for r in conn.execute("SELECT status, COUNT(*) AS n FROM tickets GROUP BY status"):
            counts[r["status"]] = r["n"]
    tickets = [{**ticket_summary(r, r["unread"]), "username": r["username"], "full_name": r["full_name"]} for r in rows]
    return {"tickets": tickets, "counts": counts, "waiting": counts["open"] + counts["customer_reply"]}


@router.get("/admin/tickets-waiting", dependencies=[Depends(require_admin)])
def admin_waiting():
    """Badge count for the admin sidebar."""
    with session() as conn:
        return {"waiting": open_ticket_count(conn)}


@router.get("/admin/tickets/{code}", dependencies=[Depends(require_admin)])
def admin_ticket(code: str):
    with session() as conn:
        row = conn.execute(
            """SELECT t.*, u.username, u.full_name, u.email, u.phone FROM tickets t
               JOIN users u ON u.id = t.user_id WHERE t.code = ?""", (code.strip().upper(),)).fetchone()
        if not row:
            raise HTTPException(404, "تیکت پیدا نشد.")
        conn.execute("UPDATE ticket_messages SET read_by_admin = 1 WHERE ticket_id = ? AND sender = 'user'", (row["id"],))
        others = conn.execute("SELECT COUNT(*) FROM tickets WHERE user_id = ? AND id != ?",
                              (row["user_id"], row["id"])).fetchone()[0]
        return {
            **ticket_summary(row),
            "customer": {"username": row["username"], "full_name": row["full_name"], "email": row["email"],
                         "phone": row["phone"], "other_tickets": others},
            "messages": messages_for(conn, row["id"]),
        }


@router.post("/admin/tickets/{code}/messages", dependencies=[Depends(require_admin)])
async def admin_reply(
    code: str,
    background: BackgroundTasks,
    body: str = Form(...),
    close: bool = Form(False),
    files: list[UploadFile] | None = File(None),
):
    text = clean_body(body)
    with session() as conn:
        row = conn.execute(
            "SELECT t.*, u.email, u.full_name, u.username FROM tickets t JOIN users u ON u.id = t.user_id "
            "WHERE t.code = ?", (code.strip().upper(),)).fetchone()
        if not row:
            raise HTTPException(404, "تیکت پیدا نشد.")
    attachments = await save_attachments(files)
    with session() as conn:
        add_message(conn, row["id"], "admin", text, attachments)
        conn.execute("UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?",
                     ("closed" if close else "answered", now_iso(), row["id"]))
    if row["email"]:
        background.add_task(mailer.ticket_reply_email, row["email"], row["full_name"] or row["username"],
                            row["code"], row["subject"], text)
    return {"ok": True}


class TicketUpdate(BaseModel):
    status: str


@router.put("/admin/tickets/{code}", dependencies=[Depends(require_admin)])
def admin_update(code: str, body: TicketUpdate):
    if body.status not in STATUS:
        raise HTTPException(422, "وضعیت نامعتبر است.")
    with session() as conn:
        cur = conn.execute("UPDATE tickets SET status = ?, updated_at = ? WHERE code = ?",
                           (body.status, now_iso(), code.strip().upper()))
        if not cur.rowcount:
            raise HTTPException(404, "تیکت پیدا نشد.")
    return {"ok": True}
