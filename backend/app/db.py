"""SQLite storage for the web shop.

Laptops are stored per *unit* (one row = one physical device with its own
grade, battery health, photos and test report) - that's what powers the
"laptop passport" page. Accessories are normal stock-counted products.
"""
import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DATA_DIR = Path(os.environ.get("RETECH_DATA_DIR", Path(__file__).resolve().parent.parent / "data"))
DB_PATH = DATA_DIR / "shop.db"
UPLOAD_DIR = DATA_DIR / "uploads"

SCHEMA_VERSION = 4

SCHEMA = """
CREATE TABLE IF NOT EXISTS laptops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    serial TEXT NOT NULL DEFAULT '',
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    cpu TEXT NOT NULL DEFAULT '',
    cpu_tier INTEGER NOT NULL DEFAULT 5,       -- 3/5/7/9 (i3/i5/i7/i9 or Ryzen 3/5/7/9)
    cpu_gen INTEGER NOT NULL DEFAULT 8,
    cpu_cores INTEGER NOT NULL DEFAULT 4,
    ram_gb INTEGER NOT NULL DEFAULT 8,
    ram_max_gb INTEGER NOT NULL DEFAULT 16,
    storage_gb INTEGER NOT NULL DEFAULT 256,
    storage_type TEXT NOT NULL DEFAULT 'SSD',
    gpu TEXT NOT NULL DEFAULT '',
    gpu_dedicated INTEGER NOT NULL DEFAULT 0,
    screen_inch REAL NOT NULL DEFAULT 14,
    screen_res TEXT NOT NULL DEFAULT 'FHD',
    touch INTEGER NOT NULL DEFAULT 0,
    backlit INTEGER NOT NULL DEFAULT 0,
    weight_kg REAL NOT NULL DEFAULT 1.6,
    grade TEXT NOT NULL DEFAULT 'B',           -- A / B / C cosmetic grade
    grade_notes TEXT NOT NULL DEFAULT '',
    battery_health INTEGER NOT NULL DEFAULT 85, -- percent of design capacity
    battery_cycles INTEGER NOT NULL DEFAULT 200,
    test_report TEXT NOT NULL DEFAULT '[]',    -- JSON [{name, status: ok|warn|fail, note}]
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,                    -- toman
    new_price INTEGER NOT NULL DEFAULT 0,      -- price of an equivalent new laptop
    warranty_months INTEGER NOT NULL DEFAULT 3,
    color TEXT NOT NULL DEFAULT '#3a3f4b',
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'available',  -- available / reserved / sold
    reserved_until TEXT,
    arrived_at TEXT NOT NULL DEFAULT (date('now'))
);

CREATE TABLE IF NOT EXISTS laptop_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    laptop_id INTEGER NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
    path TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS accessories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    old_price INTEGER NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    compatible TEXT NOT NULL DEFAULT '["*"]',  -- JSON list of brands ("*" = universal)
    icon TEXT NOT NULL DEFAULT 'package',
    image TEXT NOT NULL DEFAULT '',
    upgrade_kind TEXT NOT NULL DEFAULT '',     -- 'ram' / 'ssd' for checkout upgrades
    published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT 'percent',      -- percent / fixed
    value INTEGER NOT NULL,
    min_total INTEGER NOT NULL DEFAULT 0,
    max_discount INTEGER NOT NULL DEFAULT 0,   -- 0 = no cap
    max_uses INTEGER NOT NULL DEFAULT 0,       -- 0 = unlimited
    uses INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT,
    active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    province TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    shipping_method TEXT NOT NULL,
    shipping_cost INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL,
    payment_ref TEXT NOT NULL DEFAULT '',
    subtotal INTEGER NOT NULL,
    bundle_discount INTEGER NOT NULL DEFAULT 0,
    coupon_code TEXT NOT NULL DEFAULT '',
    coupon_discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    admin_note TEXT NOT NULL DEFAULT '',
    tracking_code TEXT NOT NULL DEFAULT '',
    paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,                        -- laptop / accessory / upgrade
    ref_id INTEGER NOT NULL,
    ref_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    unit_price INTEGER NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    line_total INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    laptop_id INTEGER NOT NULL REFERENCES laptops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    extras TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active',     -- active / completed / cancelled
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tradein_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact TEXT NOT NULL,
    details TEXT NOT NULL,
    estimate INTEGER NOT NULL,
    handled INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    handled INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS admin_sessions (
    token TEXT PRIMARY KEY,
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    email_verified INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS email_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL,                     -- verify / reset
    expires_at TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS addresses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'خانه',
    receiver TEXT NOT NULL,
    phone TEXT NOT NULL,
    province TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    order_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',       -- open / answered / customer_reply / closed
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS ticket_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    sender TEXT NOT NULL,                      -- user / admin
    body TEXT NOT NULL,
    attachments TEXT NOT NULL DEFAULT '[]',    -- JSON list of upload paths
    read_by_user INTEGER NOT NULL DEFAULT 0,
    read_by_admin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_tickets_user ON tickets(user_id);
"""

# Columns added to existing tables after the first release (version -> statements).
MIGRATIONS = {
    3: [
        "ALTER TABLE orders ADD COLUMN user_id INTEGER REFERENCES users(id)",
        "ALTER TABLE orders ADD COLUMN email TEXT NOT NULL DEFAULT ''",
        "UPDATE accessories SET description = REPLACE(description, ' با ۷ روز ضمانت بازگشت و', ' با')",
    ],
    4: [],   # tickets + ticket_messages (new tables only)
}


def connect() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def session():
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def schema_version() -> int:
    if not DB_PATH.exists():
        return 0
    with session() as conn:
        return conn.execute("PRAGMA user_version").fetchone()[0]


def init_db() -> None:
    """Create missing tables and apply column migrations, keeping all data."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    with session() as conn:
        current = conn.execute("PRAGMA user_version").fetchone()[0]
        conn.executescript(SCHEMA)
        if current:
            for version in sorted(MIGRATIONS):
                if version > current:
                    for statement in MIGRATIONS[version]:
                        try:
                            conn.execute(statement)
                        except sqlite3.OperationalError as error:
                            if "duplicate column" not in str(error):
                                raise
        else:
            for statement in MIGRATIONS[3][:2]:
                try:
                    conn.execute(statement)
                except sqlite3.OperationalError:
                    pass
        conn.execute("CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)")
        conn.execute(f"PRAGMA user_version = {SCHEMA_VERSION}")


def image_url(path: str) -> str:
    return f"/uploads/{path}" if path else ""


def row_to_laptop(row: sqlite3.Row, images: list[str] | None = None) -> dict:
    data = dict(row)
    data["test_report"] = json.loads(data.get("test_report") or "[]")
    for key in ("touch", "backlit", "gpu_dedicated", "featured", "published"):
        data[key] = bool(data[key])
    data["images"] = [image_url(p) for p in (images or [])]
    return data


def row_to_accessory(row: sqlite3.Row) -> dict:
    data = dict(row)
    data["compatible"] = json.loads(data.get("compatible") or "[]")
    data["published"] = bool(data["published"])
    data["image"] = image_url(data.get("image") or "")
    return data


def images_for(conn: sqlite3.Connection, laptop_ids: list[int]) -> dict[int, list[str]]:
    if not laptop_ids:
        return {}
    marks = ",".join("?" * len(laptop_ids))
    result: dict[int, list[str]] = {i: [] for i in laptop_ids}
    for row in conn.execute(
        f"SELECT laptop_id, path FROM laptop_images WHERE laptop_id IN ({marks}) ORDER BY sort_order, id",
        laptop_ids,
    ):
        result[row["laptop_id"]].append(row["path"])
    return result


def laptops_with_images(conn: sqlite3.Connection, rows: list[sqlite3.Row]) -> list[dict]:
    images = images_for(conn, [r["id"] for r in rows])
    return [row_to_laptop(r, images.get(r["id"])) for r in rows]
