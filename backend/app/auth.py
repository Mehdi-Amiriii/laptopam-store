"""Customer accounts: register / login (username or email + password), email
verification and password reset over SMTP, profile, addresses and order history.
"""
import base64
import hashlib
import hmac
import re
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from . import mailer, settings
from .common import ORDER_STATUS, normalize_phone, now_iso, release_expired, to_ascii_digits
from .db import session

router = APIRouter(prefix="/api")

COOKIE = "rt_session"
SESSION_DAYS = 30
USERNAME_RE = re.compile(r"^[A-Za-z][A-Za-z0-9_.]{2,29}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")
TOKEN_TTL = {"verify": timedelta(hours=48), "reset": timedelta(hours=1)}


# ---------------------------------------------------------------- passwords
def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return "scrypt$16384$8$1$" + base64.b64encode(salt).decode() + "$" + base64.b64encode(digest).decode()


def verify_password(password: str, stored: str) -> bool:
    try:
        _, n, r, p, salt, digest = stored.split("$")
        candidate = hashlib.scrypt(password.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p), dklen=32)
        return hmac.compare_digest(candidate, base64.b64decode(digest))
    except (ValueError, TypeError):
        return False


def check_password_strength(password: str) -> None:
    if len(password) < 8 or not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise HTTPException(422, "رمز عبور باید حداقل ۸ کاراکتر و شامل حرف انگلیسی و عدد باشد.")


def sha(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# ---------------------------------------------------------------- rate limiting
_failures: dict[str, deque] = defaultdict(deque)
WINDOW_SECONDS = 15 * 60
MAX_FAILURES = 6


def _client_key(request: Request, extra: str) -> str:
    ip = request.headers.get("x-forwarded-for", "").split(",")[0].strip() or (request.client.host if request.client else "")
    return f"{ip}|{extra.lower()}"


def _check_rate(key: str) -> None:
    window = _failures[key]
    while window and window[0] < time.time() - WINDOW_SECONDS:
        window.popleft()
    if len(window) >= MAX_FAILURES:
        raise HTTPException(429, "تعداد تلاش‌های ناموفق زیاد است؛ ۱۵ دقیقه‌ی دیگر دوباره امتحان کنید.")


def _record_failure(key: str) -> None:
    _failures[key].append(time.time())


def _clear_failures(*identifiers: str) -> None:
    """Forget failed logins for this account (after a successful login or reset)."""
    wanted = {i.lower() for i in identifiers if i}
    for key in [k for k in _failures if k.split("|", 1)[-1] in wanted]:
        _failures.pop(key, None)


# ---------------------------------------------------------------- sessions
def start_session(conn, response: Response, user_id: int) -> None:
    token = secrets.token_urlsafe(32)
    expires = datetime.now() + timedelta(days=SESSION_DAYS)
    conn.execute("DELETE FROM user_sessions WHERE expires_at < ?", (datetime.now().isoformat(),))
    conn.execute("INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?,?,?)",
                 (sha(token), user_id, expires.isoformat()))
    conn.execute("UPDATE users SET last_login_at = ? WHERE id = ?", (now_iso(), user_id))
    response.set_cookie(COOKIE, token, max_age=SESSION_DAYS * 86400, httponly=True, samesite="lax", path="/",
                        secure=settings.COOKIE_SECURE)


def current_user(request: Request) -> dict | None:
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    with session() as conn:
        row = conn.execute(
            """SELECT u.* FROM user_sessions s JOIN users u ON u.id = s.user_id
               WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1""",
            (sha(token), datetime.now().isoformat()),
        ).fetchone()
    return dict(row) if row else None


def require_user(request: Request) -> dict:
    user = current_user(request)
    if not user:
        raise HTTPException(401, "ابتدا وارد حساب کاربری شوید.")
    return user


def public_user(user: dict) -> dict:
    return {
        "id": user["id"], "username": user["username"], "email": user["email"], "full_name": user["full_name"],
        "phone": user["phone"], "email_verified": bool(user["email_verified"]), "created_at": user["created_at"],
    }


def issue_token(conn, user_id: int, purpose: str) -> str:
    token = secrets.token_urlsafe(32)
    conn.execute("UPDATE email_tokens SET used = 1 WHERE user_id = ? AND purpose = ? AND used = 0", (user_id, purpose))
    conn.execute("INSERT INTO email_tokens (token_hash, user_id, purpose, expires_at) VALUES (?,?,?,?)",
                 (sha(token), user_id, purpose, (datetime.now() + TOKEN_TTL[purpose]).isoformat()))
    return token


def consume_token(conn, token: str, purpose: str) -> int:
    row = conn.execute(
        "SELECT user_id, expires_at, used FROM email_tokens WHERE token_hash = ? AND purpose = ?",
        (sha(token), purpose)).fetchone()
    if not row or row["used"] or row["expires_at"] < datetime.now().isoformat():
        raise HTTPException(400, "این لینک نامعتبر است یا منقضی شده است.")
    conn.execute("UPDATE email_tokens SET used = 1 WHERE token_hash = ?", (sha(token),))
    return row["user_id"]


# ---------------------------------------------------------------- auth endpoints
class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
    full_name: str = Field(default="", max_length=80)


@router.post("/auth/register")
def register(body: RegisterRequest, request: Request, response: Response, background: BackgroundTasks):
    username = body.username.strip()
    email = body.email.strip().lower()
    if not USERNAME_RE.match(username):
        raise HTTPException(422, "نام کاربری باید ۳ تا ۳۰ کاراکتر انگلیسی باشد و با حرف شروع شود (عدد، _ و . مجاز است).")
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "ایمیل معتبر نیست.")
    check_password_strength(body.password)
    with session() as conn:
        if conn.execute("SELECT 1 FROM users WHERE username = ?", (username,)).fetchone():
            raise HTTPException(409, "این نام کاربری قبلاً ثبت شده است.")
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(409, "با این ایمیل قبلاً حساب ساخته شده است؛ وارد شوید یا رمز را بازیابی کنید.")
        cur = conn.execute("INSERT INTO users (username, email, password_hash, full_name) VALUES (?,?,?,?)",
                           (username, email, hash_password(body.password), body.full_name.strip()))
        user_id = cur.lastrowid
        token = issue_token(conn, user_id, "verify")
        start_session(conn, response, user_id)
        user = dict(conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())
    background.add_task(mailer.verification_email, email, body.full_name.strip() or username, token)
    return {"user": public_user(user)}


class LoginRequest(BaseModel):
    identifier: str          # username or email
    password: str


@router.post("/auth/login")
def login(body: LoginRequest, request: Request, response: Response):
    key = _client_key(request, body.identifier)
    _check_rate(key)
    identifier = body.identifier.strip()
    with session() as conn:
        row = conn.execute("SELECT * FROM users WHERE (username = ? OR email = ?) AND active = 1",
                           (identifier, identifier.lower())).fetchone()
        if not row or not verify_password(body.password, row["password_hash"]):
            _record_failure(key)
            raise HTTPException(401, "نام کاربری/ایمیل یا رمز عبور اشتباه است.")
        start_session(conn, response, row["id"])
    _clear_failures(row["username"], row["email"])
    return {"user": public_user(dict(row))}


@router.post("/auth/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token:
        with session() as conn:
            conn.execute("DELETE FROM user_sessions WHERE token_hash = ?", (sha(token),))
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/auth/me")
def me(request: Request):
    user = current_user(request)
    return {"user": public_user(user) if user else None}


class TokenRequest(BaseModel):
    token: str


@router.post("/auth/verify")
def verify_email(body: TokenRequest):
    with session() as conn:
        user_id = consume_token(conn, body.token, "verify")
        conn.execute("UPDATE users SET email_verified = 1 WHERE id = ?", (user_id,))
    return {"ok": True}


@router.post("/auth/resend-verification")
def resend_verification(background: BackgroundTasks, user: dict = Depends(require_user)):
    if user["email_verified"]:
        return {"ok": True, "already": True}
    with session() as conn:
        recent = conn.execute(
            "SELECT 1 FROM email_tokens WHERE user_id = ? AND purpose = 'verify' AND expires_at > ?",
            (user["id"], (datetime.now() + TOKEN_TTL["verify"] - timedelta(minutes=2)).isoformat())).fetchone()
        if recent:
            raise HTTPException(429, "ایمیل تأیید همین الان ارسال شده؛ چند دقیقه صبر کنید.")
        token = issue_token(conn, user["id"], "verify")
    background.add_task(mailer.verification_email, user["email"], user["full_name"] or user["username"], token)
    return {"ok": True}


class ForgotRequest(BaseModel):
    email: str


@router.post("/auth/forgot")
def forgot(body: ForgotRequest, request: Request, background: BackgroundTasks):
    key = _client_key(request, "forgot")
    _check_rate(key)
    _record_failure(key)   # counts every request: max 6 reset emails / 15 min per IP
    with session() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ? AND active = 1", (body.email.strip().lower(),)).fetchone()
        if row:
            token = issue_token(conn, row["id"], "reset")
            background.add_task(mailer.reset_email, row["email"], row["full_name"] or row["username"], token)
    # Same answer either way, so the form can't be used to discover accounts.
    return {"ok": True}


class ResetRequest(BaseModel):
    token: str
    password: str


@router.post("/auth/reset")
def reset_password(body: ResetRequest, response: Response):
    check_password_strength(body.password)
    with session() as conn:
        user_id = consume_token(conn, body.token, "reset")
        conn.execute("UPDATE users SET password_hash = ?, email_verified = 1 WHERE id = ?",
                     (hash_password(body.password), user_id))
        conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user_id,))
        start_session(conn, response, user_id)
        row = conn.execute("SELECT username, email FROM users WHERE id = ?", (user_id,)).fetchone()
    _clear_failures(row["username"], row["email"])
    return {"ok": True}


# ---------------------------------------------------------------- account
class ProfileUpdate(BaseModel):
    full_name: str = Field(default="", max_length=80)
    phone: str = ""
    email: str


@router.put("/account/profile")
def update_profile(body: ProfileUpdate, background: BackgroundTasks, user: dict = Depends(require_user)):
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "ایمیل معتبر نیست.")
    phone = normalize_phone(body.phone) if body.phone.strip() else ""
    with session() as conn:
        if email != user["email"].lower():
            if conn.execute("SELECT 1 FROM users WHERE email = ? AND id != ?", (email, user["id"])).fetchone():
                raise HTTPException(409, "این ایمیل برای حساب دیگری ثبت شده است.")
            conn.execute("UPDATE users SET email = ?, email_verified = 0 WHERE id = ?", (email, user["id"]))
            token = issue_token(conn, user["id"], "verify")
            background.add_task(mailer.verification_email, email, body.full_name or user["username"], token)
        conn.execute("UPDATE users SET full_name = ?, phone = ? WHERE id = ?", (body.full_name.strip(), phone, user["id"]))
        updated = dict(conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())
    return {"user": public_user(updated)}


class PasswordChange(BaseModel):
    current_password: str
    new_password: str


@router.put("/account/password")
def change_password(body: PasswordChange, request: Request, response: Response, user: dict = Depends(require_user)):
    if not verify_password(body.current_password, user["password_hash"]):
        raise HTTPException(400, "رمز فعلی اشتباه است.")
    check_password_strength(body.new_password)
    with session() as conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(body.new_password), user["id"]))
        conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user["id"],))   # sign out other devices
        start_session(conn, response, user["id"])
    return {"ok": True}


@router.get("/account/orders")
def my_orders(user: dict = Depends(require_user)):
    with session() as conn:
        release_expired(conn)
        rows = conn.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC", (user["id"],)).fetchall()
        result = []
        for row in rows:
            items = [r["title"] for r in conn.execute(
                "SELECT title FROM order_items WHERE order_id = ? AND kind != 'upgrade' ORDER BY id", (row["id"],))]
            result.append({
                "code": row["code"], "status": row["status"], "status_label": ORDER_STATUS.get(row["status"], row["status"]),
                "total": row["total"], "created_at": row["created_at"], "phone": row["phone"], "items": items,
                "payment_method": row["payment_method"],
            })
    return result


@router.get("/account/orders/{code}")
def my_order(code: str, user: dict = Depends(require_user)):
    from .orders import order_payload
    with session() as conn:
        release_expired(conn)
        row = conn.execute("SELECT * FROM orders WHERE code = ? AND user_id = ?", (code.upper(), user["id"])).fetchone()
        if not row:
            raise HTTPException(404, "سفارش پیدا نشد.")
        return order_payload(conn, row)


# ---------------------------------------------------------------- addresses
class AddressIn(BaseModel):
    title: str = Field(default="خانه", max_length=30)
    receiver: str = Field(min_length=3, max_length=80)
    phone: str
    province: str = Field(min_length=2, max_length=40)
    city: str = Field(min_length=2, max_length=40)
    address: str = Field(min_length=10, max_length=300)
    postal_code: str
    is_default: bool = False


def clean_address(body: AddressIn) -> tuple:
    postal = to_ascii_digits(body.postal_code).replace("-", "").strip()
    if not (postal.isdigit() and len(postal) == 10):
        raise HTTPException(422, "کد پستی باید ۱۰ رقم باشد.")
    return (body.title.strip() or "خانه", body.receiver.strip(), normalize_phone(body.phone), body.province.strip(),
            body.city.strip(), body.address.strip(), postal)


@router.get("/account/addresses")
def list_addresses(user: dict = Depends(require_user)):
    with session() as conn:
        return [dict(r) | {"is_default": bool(r["is_default"])} for r in conn.execute(
            "SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC", (user["id"],))]


@router.post("/account/addresses")
def add_address(body: AddressIn, user: dict = Depends(require_user)):
    values = clean_address(body)
    with session() as conn:
        count = conn.execute("SELECT COUNT(*) FROM addresses WHERE user_id = ?", (user["id"],)).fetchone()[0]
        if count >= 10:
            raise HTTPException(409, "حداکثر ۱۰ نشانی می‌توانید ذخیره کنید.")
        make_default = body.is_default or count == 0
        if make_default:
            conn.execute("UPDATE addresses SET is_default = 0 WHERE user_id = ?", (user["id"],))
        cur = conn.execute(
            "INSERT INTO addresses (user_id, title, receiver, phone, province, city, address, postal_code, is_default)"
            " VALUES (?,?,?,?,?,?,?,?,?)", (user["id"], *values, int(make_default)))
    return {"id": cur.lastrowid}


@router.put("/account/addresses/{address_id}")
def update_address(address_id: int, body: AddressIn, user: dict = Depends(require_user)):
    values = clean_address(body)
    with session() as conn:
        if body.is_default:
            conn.execute("UPDATE addresses SET is_default = 0 WHERE user_id = ?", (user["id"],))
        updated = conn.execute(
            "UPDATE addresses SET title=?, receiver=?, phone=?, province=?, city=?, address=?, postal_code=?,"
            " is_default = CASE WHEN ? THEN 1 ELSE is_default END WHERE id = ? AND user_id = ?",
            (*values, int(body.is_default), address_id, user["id"])).rowcount
        if not updated:
            raise HTTPException(404, "نشانی پیدا نشد.")
    return {"ok": True}


@router.delete("/account/addresses/{address_id}")
def delete_address(address_id: int, user: dict = Depends(require_user)):
    with session() as conn:
        conn.execute("DELETE FROM addresses WHERE id = ? AND user_id = ?", (address_id, user["id"]))
        if not conn.execute("SELECT 1 FROM addresses WHERE user_id = ? AND is_default = 1", (user["id"],)).fetchone():
            conn.execute("UPDATE addresses SET is_default = 1 WHERE id = (SELECT MAX(id) FROM addresses WHERE user_id = ?)",
                         (user["id"],))
    return {"ok": True}
