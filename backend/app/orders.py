"""Cart quotes, checkout, order tracking and the (mock) payment gateway."""
import secrets
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, Field

from .common import (ORDER_STATUS, add_event, normalize_phone, now_iso, release_expired,
                     to_ascii_digits)
from . import mailer
from .auth import EMAIL_RE, current_user
from .db import session
from .pricing import CARD_TO_CARD, PAYMENT_METHODS, SHIPPING_METHODS, QuoteRequest, quote

router = APIRouter(prefix="/api")


@router.post("/cart/quote")
def cart_quote(request: QuoteRequest):
    with session() as conn:
        release_expired(conn)
        return quote(conn, request)


class Customer(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    phone: str
    email: str = Field(default="", max_length=120)
    province: str = Field(default="", max_length=40)
    city: str = Field(default="", max_length=40)
    address: str = Field(default="", max_length=300)
    postal_code: str = Field(default="", max_length=12)
    note: str = Field(default="", max_length=500)


class CheckoutRequest(QuoteRequest):
    payment_method: str = "online"
    customer: Customer


def new_order_code(conn) -> str:
    while True:
        code = f"RT-{datetime.now():%y%m}{secrets.randbelow(90000) + 10000}"
        if not conn.execute("SELECT 1 FROM orders WHERE code = ?", (code,)).fetchone():
            return code


@router.post("/orders")
def create_order(request: CheckoutRequest, http: Request, background: BackgroundTasks):
    customer = request.customer
    phone = normalize_phone(customer.phone)
    user = current_user(http)
    email = (customer.email.strip().lower() or (user["email"] if user else ""))
    if email and not EMAIL_RE.match(email):
        raise HTTPException(422, "ایمیل معتبر نیست.")
    if request.payment_method not in PAYMENT_METHODS:
        raise HTTPException(422, "روش پرداخت نامعتبر است.")
    if request.shipping_method not in SHIPPING_METHODS:
        raise HTTPException(422, "روش ارسال نامعتبر است.")
    if request.shipping_method != "pickup":
        postal = to_ascii_digits(customer.postal_code).replace("-", "").strip()
        if len(customer.address.strip()) < 10 or not customer.city.strip():
            raise HTTPException(422, "لطفاً شهر و نشانی کامل را وارد کنید.")
        if not (postal.isdigit() and len(postal) == 10):
            raise HTTPException(422, "کد پستی باید ۱۰ رقم باشد.")
    else:
        postal = ""
    if request.payment_method == "cod" and request.shipping_method == "post":
        raise HTTPException(422, "پرداخت در محل فقط برای ارسال با پیک یا تحویل حضوری ممکن است.")

    with session() as conn:
        release_expired(conn)
        q = quote(conn, request)
        if not q["lines"]:
            raise HTTPException(422, "سبد خرید خالی است.")
        if q["problems"]:
            raise HTTPException(409, " ".join(q["problems"]))

        # Claim stock atomically: a laptop can only be sold once.
        for line in q["lines"]:
            if line["kind"] == "laptop":
                claimed = conn.execute(
                    "UPDATE laptops SET status = 'sold' WHERE id = ? AND status = 'available'", (line["ref_id"],)
                ).rowcount
                if not claimed:
                    raise HTTPException(409, f"«{line['title']}» همین الان فروخته شد.")
            stock_items = line.get("upgrades", []) if line["kind"] == "laptop" else [line]
            for item in stock_items:
                claimed = conn.execute(
                    "UPDATE accessories SET stock = stock - ? WHERE id = ? AND stock >= ?",
                    (item["qty"], item["ref_id"], item["qty"]),
                ).rowcount
                if not claimed:
                    raise HTTPException(409, f"موجودی «{item['title']}» کافی نیست.")

        status = "processing" if request.payment_method == "cod" else "pending_payment"
        code = new_order_code(conn)
        cur = conn.execute(
            """INSERT INTO orders (code, status, customer_name, phone, province, city, address, postal_code, note,
                   shipping_method, shipping_cost, payment_method, subtotal, bundle_discount, coupon_code,
                   coupon_discount, total, user_id, email)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (code, status, customer.name.strip(), phone, customer.province.strip(), customer.city.strip(),
             customer.address.strip(), postal, customer.note.strip(), q["shipping_method"], q["shipping_cost"],
             request.payment_method, q["subtotal"], q["bundle_discount"], q["coupon_code"], q["coupon_discount"],
             q["total"], user["id"] if user else None, email),
        )
        order_id = cur.lastrowid
        for line in q["lines"]:
            for item in [line] + line.get("upgrades", []):
                conn.execute(
                    "INSERT INTO order_items (order_id, kind, ref_id, ref_slug, title, unit_price, qty, line_total)"
                    " VALUES (?,?,?,?,?,?,?,?)",
                    (order_id, item["kind"], item["ref_id"], item["slug"], item["title"], item["unit_price"],
                     item["qty"], item["line_total"]),
                )
        if q["coupon_code"]:
            conn.execute("UPDATE coupons SET uses = uses + 1 WHERE code = ?", (q["coupon_code"],))
        add_event(conn, order_id, "created", "سفارش ثبت شد")
        if status == "processing":
            add_event(conn, order_id, "processing", "پرداخت در محل؛ سفارش برای آماده‌سازی ارسال شد")
        if request.payment_method != "online":
            # Online orders are emailed once the payment succeeds.
            background.add_task(mailer.order_email, order_payload(conn, conn.execute(
                "SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()), "سفارش شما با موفقیت ثبت شد.")

    return {
        "code": code,
        "status": status,
        "total": q["total"],
        "payment_url": f"/payment?code={code}" if request.payment_method == "online" else None,
    }


def load_order(conn, code: str, phone: str) -> dict:
    row = conn.execute("SELECT * FROM orders WHERE code = ?", (code.strip().upper(),)).fetchone()
    if not row or row["phone"] != normalize_phone(phone):
        raise HTTPException(404, "سفارشی با این کد و شماره موبایل پیدا نشد.")
    return order_payload(conn, row)


def order_payload(conn, row) -> dict:
    order = dict(row)
    order["status_label"] = ORDER_STATUS.get(order["status"], order["status"])
    order["shipping_label"] = SHIPPING_METHODS.get(order["shipping_method"], {}).get("label", "")
    order["payment_label"] = PAYMENT_METHODS.get(order["payment_method"], "")
    order["items"] = [dict(r) for r in conn.execute(
        "SELECT kind, ref_slug, title, unit_price, qty, line_total FROM order_items WHERE order_id = ? ORDER BY id",
        (row["id"],))]
    order["events"] = [dict(r) for r in conn.execute(
        "SELECT status, note, created_at FROM order_events WHERE order_id = ? ORDER BY id", (row["id"],))]
    if order["payment_method"] == "card":
        order["card_to_card"] = CARD_TO_CARD
    return order


@router.get("/orders/{code}")
def get_order(code: str, phone: str):
    with session() as conn:
        release_expired(conn)
        return load_order(conn, code, phone)


class PaymentResult(BaseModel):
    phone: str
    success: bool


@router.post("/orders/{code}/pay")
def mock_payment(code: str, result: PaymentResult, background: BackgroundTasks):
    """Stand-in for the bank gateway callback. Replace with the real
    Zarinpal/Zibal request+verify calls once the merchant account is active."""
    with session() as conn:
        order = load_order(conn, code, result.phone)
        if order["status"] not in ("pending_payment", "payment_failed"):
            raise HTTPException(409, "این سفارش در وضعیت پرداخت نیست.")
        if result.success:
            ref = f"{secrets.randbelow(9_000_000_000) + 1_000_000_000}"
            conn.execute("UPDATE orders SET status = 'processing', paid_at = ?, payment_ref = ?, updated_at = ? "
                         "WHERE id = ?", (now_iso(), ref, now_iso(), order["id"]))
            add_event(conn, order["id"], "paid", f"پرداخت موفق — کد پیگیری بانک {ref}")
            add_event(conn, order["id"], "processing", "سفارش برای آماده‌سازی ارسال شد")
            paid = load_order(conn, code, result.phone)
            background.add_task(mailer.order_email, paid, "پرداخت شما موفق بود و سفارش در حال آماده‌سازی است.")
            return paid
        else:
            conn.execute("UPDATE orders SET status = 'payment_failed', updated_at = ? WHERE id = ?",
                         (now_iso(), order["id"]))
            add_event(conn, order["id"], "payment_failed", "پرداخت ناموفق بود یا لغو شد")
        return load_order(conn, code, result.phone)


class CardReceipt(BaseModel):
    phone: str
    reference: str = Field(min_length=4, max_length=40)


@router.post("/orders/{code}/card-receipt")
def card_receipt(code: str, receipt: CardReceipt):
    with session() as conn:
        order = load_order(conn, code, receipt.phone)
        if order["payment_method"] != "card" or order["status"] not in ("pending_payment", "payment_failed"):
            raise HTTPException(409, "برای این سفارش امکان ثبت رسید وجود ندارد.")
        reference = to_ascii_digits(receipt.reference).strip()
        conn.execute("UPDATE orders SET status = 'pending_review', payment_ref = ?, updated_at = ? WHERE id = ?",
                     (reference, now_iso(), order["id"]))
        add_event(conn, order["id"], "pending_review", f"رسید کارت به کارت ثبت شد ({reference})")
        return load_order(conn, code, receipt.phone)
