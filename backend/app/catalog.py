"""Public storefront endpoints: catalog, search, finder, reservations, trade-in, contact."""
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from . import scoring
from .common import normalize_phone, release_expired, with_extras
from .db import laptops_with_images, row_to_accessory, session

router = APIRouter(prefix="/api")

RESERVATION_HOURS = 24
LAPTOP_SORTS = {
    "newest": "arrived_at DESC, id DESC",
    "price_asc": "price ASC",
    "price_desc": "price DESC",
    "battery": "battery_health DESC",
    "featured": "featured DESC, arrived_at DESC",
}


@router.get("/stats")
def stats():
    with session() as conn:
        release_expired(conn)
        row = conn.execute(
            "SELECT COUNT(*), MIN(price), AVG(battery_health) FROM laptops "
            "WHERE status = 'available' AND published = 1"
        ).fetchone()
        brands = [r[0] for r in conn.execute(
            "SELECT DISTINCT brand FROM laptops WHERE published = 1 AND status != 'sold' ORDER BY brand")]
        categories = [r[0] for r in conn.execute(
            "SELECT DISTINCT category FROM accessories WHERE published = 1 ORDER BY category")]
    return {
        "laptops_available": row[0],
        "min_price": row[1] or 0,
        "avg_battery": round(row[2] or 0),
        "brands": brands,
        "accessory_categories": categories,
        "checks": 12,
    }


@router.get("/laptops")
def list_laptops(
    brand: str | None = None,
    grade: str | None = None,
    min_ram: int | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    q: str | None = None,
    slugs: str | None = None,
    sort: str = "newest",
    include_sold: bool = False,
    limit: int = Query(60, le=200),
):
    where = ["published = 1"]
    params: list = []
    if not include_sold and not slugs:
        where.append("status != 'sold'")
    if brand:
        where.append("brand = ?")
        params.append(brand)
    if grade:
        where.append("grade = ?")
        params.append(grade.upper())
    if min_ram:
        where.append("ram_gb >= ?")
        params.append(min_ram)
    if min_price:
        where.append("price >= ?")
        params.append(min_price)
    if max_price:
        where.append("price <= ?")
        params.append(max_price)
    if q:
        where.append("(brand || ' ' || model || ' ' || cpu || ' ' || gpu) LIKE ?")
        params.append(f"%{q.strip()}%")
    if slugs:
        wanted = [s for s in slugs.split(",") if s][:4]
        where.append(f"slug IN ({','.join('?' * len(wanted))})")
        params.extend(wanted)
    order = LAPTOP_SORTS.get(sort, LAPTOP_SORTS["newest"])
    with session() as conn:
        release_expired(conn)
        rows = conn.execute(
            f"SELECT * FROM laptops WHERE {' AND '.join(where)} "
            f"ORDER BY (status = 'available') DESC, {order} LIMIT ?",
            (*params, limit),
        ).fetchall()
        laptops = laptops_with_images(conn, rows)
    return [with_extras(l) for l in laptops]


@router.get("/laptops/{slug}")
def get_laptop(slug: str):
    with session() as conn:
        release_expired(conn)
        row = conn.execute("SELECT * FROM laptops WHERE slug = ? AND published = 1", (slug,)).fetchone()
        if not row:
            raise HTTPException(404, "این لپ‌تاپ پیدا نشد.")
        laptop = with_extras(laptops_with_images(conn, [row])[0])
        accessories = [row_to_accessory(r) for r in conn.execute(
            "SELECT * FROM accessories WHERE stock > 0 AND published = 1 ORDER BY category, price")]
        similar_rows = conn.execute(
            "SELECT * FROM laptops WHERE status = 'available' AND published = 1 AND slug != ? "
            "ORDER BY ABS(price - ?) LIMIT 4", (slug, laptop["price"])).fetchall()
        similar = [with_extras(l) for l in laptops_with_images(conn, similar_rows)]

    def fits(acc: dict) -> bool:
        return "*" in acc["compatible"] or laptop["brand"] in acc["compatible"]

    compatible = [a for a in accessories if fits(a)]
    upgrades = {
        "ram": [a for a in compatible if a["upgrade_kind"] == "ram" and laptop["ram_max_gb"] > laptop["ram_gb"]],
        "ssd": [a for a in compatible if a["upgrade_kind"] == "ssd"],
    }
    return {
        "laptop": laptop,
        "upgrades": upgrades,
        "accessories": [a for a in compatible if not a["upgrade_kind"]][:8],
        "similar": similar,
    }


@router.get("/accessories")
def list_accessories(category: str | None = None, q: str | None = None):
    where = ["published = 1"]
    params: list = []
    if category:
        where.append("category = ?")
        params.append(category)
    if q:
        where.append("(name || ' ' || category) LIKE ?")
        params.append(f"%{q.strip()}%")
    with session() as conn:
        rows = conn.execute(
            f"SELECT * FROM accessories WHERE {' AND '.join(where)} ORDER BY category, (stock > 0) DESC, price",
            params,
        )
        return [row_to_accessory(r) for r in rows]


@router.get("/accessories/{slug}")
def get_accessory(slug: str):
    with session() as conn:
        row = conn.execute("SELECT * FROM accessories WHERE slug = ? AND published = 1", (slug,)).fetchone()
        if not row:
            raise HTTPException(404, "این کالا پیدا نشد.")
        item = row_to_accessory(row)
        related = [row_to_accessory(r) for r in conn.execute(
            "SELECT * FROM accessories WHERE published = 1 AND slug != ? AND category = ? AND stock > 0 LIMIT 4",
            (slug, item["category"]))]
        if len(related) < 4:
            related += [row_to_accessory(r) for r in conn.execute(
                "SELECT * FROM accessories WHERE published = 1 AND slug != ? AND category != ? AND stock > 0 "
                "ORDER BY RANDOM() LIMIT ?", (slug, item["category"], 4 - len(related)))]
    return {"accessory": item, "related": related}


@router.get("/search")
def search(q: str = Query(min_length=1, max_length=60)):
    return {
        "laptops": list_laptops(q=q, limit=24),
        "accessories": list_accessories(q=q),
    }


# ---------------------------------------------------------------- finder
class FinderRequest(BaseModel):
    usages: list[str] = Field(default_factory=list)
    budget: int | None = None
    portable: bool = False
    min_battery: int | None = None


@router.post("/finder")
def finder(request: FinderRequest):
    with session() as conn:
        release_expired(conn)
        rows = conn.execute("SELECT * FROM laptops WHERE status = 'available' AND published = 1").fetchall()
        laptops = [with_extras(l) for l in laptops_with_images(conn, rows)]
    ranked = scoring.rank_for_finder(laptops, request.usages, request.budget,
                                     request.portable, request.min_battery)
    return ranked[:6]


# ---------------------------------------------------------------- reservations
class ReservationRequest(BaseModel):
    slug: str
    name: str = Field(min_length=2, max_length=60)
    phone: str


@router.post("/reservations")
def reserve(request: ReservationRequest):
    phone = normalize_phone(request.phone)
    until = datetime.now() + timedelta(hours=RESERVATION_HOURS)
    with session() as conn:
        release_expired(conn)
        row = conn.execute("SELECT id, status FROM laptops WHERE slug = ? AND published = 1",
                           (request.slug,)).fetchone()
        if not row:
            raise HTTPException(404, "این لپ‌تاپ پیدا نشد.")
        if row["status"] != "available":
            raise HTTPException(409, "متأسفانه این دستگاه همین الان رزرو یا فروخته شده است.")
        conn.execute("UPDATE laptops SET status = 'reserved', reserved_until = ? WHERE id = ?",
                     (until.isoformat(timespec="seconds"), row["id"]))
        cur = conn.execute(
            "INSERT INTO reservations (laptop_id, name, phone, expires_at) VALUES (?,?,?,?)",
            (row["id"], request.name.strip(), phone, until.isoformat()),
        )
    return {"reservation_id": cur.lastrowid, "expires_at": until.isoformat(timespec="minutes"),
            "hours": RESERVATION_HOURS}


# ---------------------------------------------------------------- trade-in & contact
class TradeInRequest(BaseModel):
    brand: str
    age_years: int = Field(ge=0, le=15)
    cpu_tier: int = Field(ge=3, le=9)
    ram_gb: int = Field(ge=2, le=128)
    condition: str = "B"
    works: bool = True
    contact: str | None = None


@router.post("/tradein/estimate")
def tradein(request: TradeInRequest):
    estimate = scoring.tradein_estimate(request.brand, request.age_years, request.cpu_tier,
                                        request.ram_gb, request.condition, request.works)
    if request.contact:
        contact = normalize_phone(request.contact)
        with session() as conn:
            conn.execute("INSERT INTO tradein_requests (contact, details, estimate) VALUES (?,?,?)",
                         (contact, request.model_dump_json(exclude={"contact"}), estimate))
    return {"estimate": estimate, "range": [int(estimate * 0.9), int(estimate * 1.1)]}


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    phone: str
    subject: str = Field(default="", max_length=80)
    message: str = Field(min_length=5, max_length=2000)


@router.post("/contact")
def contact(request: ContactRequest):
    phone = normalize_phone(request.phone)
    with session() as conn:
        conn.execute("INSERT INTO contact_messages (name, phone, subject, message) VALUES (?,?,?,?)",
                     (request.name.strip(), phone, request.subject.strip(), request.message.strip()))
    return {"ok": True}


@router.get("/shop-info")
def shop_info():
    from .pricing import CARD_TO_CARD, FREE_SHIPPING_OVER, PAYMENT_METHODS, SHIPPING_METHODS
    return {
        "shipping_methods": SHIPPING_METHODS,
        "payment_methods": PAYMENT_METHODS,
        "free_shipping_over": FREE_SHIPPING_OVER,
        "card_to_card": CARD_TO_CARD,
    }

