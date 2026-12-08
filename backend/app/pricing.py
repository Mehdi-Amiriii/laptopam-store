"""Server-side cart pricing. The browser only sends slugs and quantities;
every price, discount and availability check is recomputed here."""
from datetime import datetime

from pydantic import BaseModel, Field

SHIPPING_METHODS = {
    "courier": {"label": "پیک موتوری (درون‌شهری)", "cost": 180_000, "eta": "همان روز یا روز بعد"},
    "post": {"label": "پست پیشتاز (سراسر کشور)", "cost": 280_000, "eta": "۲ تا ۴ روز کاری"},
    "pickup": {"label": "تحویل حضوری از فروشگاه", "cost": 0, "eta": "از فردا، ساعت ۱۰ تا ۲۰"},
}
FREE_SHIPPING_OVER = 40_000_000

# Only online payment (bank gateway) is offered.
PAYMENT_METHODS = {
    "online": "پرداخت اینترنتی",
}
# Labels for orders placed before card-to-card / cash on delivery were removed.
LEGACY_PAYMENT_LABELS = {
    "card": "کارت به کارت",
    "cod": "پرداخت در محل (کارتخوان)",
}

BUNDLE_DISCOUNT_RATE = 0.05   # on accessories, when bought with a laptop (2+ accessories)
BUNDLE_MIN_ACCESSORIES = 2


class CartItem(BaseModel):
    kind: str                       # laptop / accessory
    slug: str
    qty: int = Field(default=1, ge=1, le=20)
    upgrades: list[str] = Field(default_factory=list)   # accessory slugs (ram/ssd) installed into a laptop


class QuoteRequest(BaseModel):
    items: list[CartItem]
    shipping_method: str = "courier"
    coupon: str = ""


def find_coupon(conn, code: str):
    code = (code or "").strip().upper()
    if not code:
        return None, ""
    row = conn.execute("SELECT * FROM coupons WHERE code = ?", (code,)).fetchone()
    if not row or not row["active"]:
        return None, "کد تخفیف معتبر نیست."
    if row["expires_at"] and row["expires_at"] < datetime.now().isoformat():
        return None, "مهلت استفاده از این کد تخفیف تمام شده است."
    if row["max_uses"] and row["uses"] >= row["max_uses"]:
        return None, "ظرفیت استفاده از این کد تخفیف تکمیل شده است."
    return row, ""


def quote(conn, request: QuoteRequest) -> dict:
    lines: list[dict] = []
    problems: list[str] = []
    accessory_count = 0
    accessory_total = 0
    has_laptop = False

    for item in request.items:
        if item.kind == "laptop":
            row = conn.execute("SELECT * FROM laptops WHERE slug = ? AND published = 1", (item.slug,)).fetchone()
            if not row:
                problems.append(f"«{item.slug}» دیگر در فروشگاه موجود نیست.")
                continue
            title = f"{row['brand']} {row['model']}"
            available = row["status"] == "available"
            if not available:
                problems.append(f"«{title}» همین الان فروخته یا رزرو شده است.")
            has_laptop = True
            line = {
                "kind": "laptop", "ref_id": row["id"], "slug": row["slug"], "title": title,
                "subtitle": f"گرید {row['grade']} · باتری {row['battery_health']}٪ · سریال {row['serial']}",
                "unit_price": row["price"], "qty": 1, "line_total": row["price"],
                "available": available, "color": row["color"], "brand": row["brand"], "upgrades": [],
            }
            for upgrade_slug in item.upgrades[:2]:
                up = conn.execute(
                    "SELECT * FROM accessories WHERE slug = ? AND upgrade_kind != '' AND published = 1",
                    (upgrade_slug,),
                ).fetchone()
                if not up or up["stock"] < 1:
                    problems.append("یکی از ارتقاهای انتخابی ناموجود است.")
                    continue
                line["upgrades"].append({
                    "kind": "upgrade", "ref_id": up["id"], "slug": up["slug"], "title": f"ارتقا: {up['name']}",
                    "unit_price": up["price"], "qty": 1, "line_total": up["price"],
                })
            lines.append(line)
        elif item.kind == "accessory":
            row = conn.execute("SELECT * FROM accessories WHERE slug = ? AND published = 1", (item.slug,)).fetchone()
            if not row:
                problems.append(f"«{item.slug}» دیگر در فروشگاه موجود نیست.")
                continue
            available = row["stock"] >= item.qty
            if not available:
                problems.append(f"از «{row['name']}» فقط {row['stock']} عدد موجود است.")
            accessory_count += item.qty
            accessory_total += row["price"] * item.qty
            lines.append({
                "kind": "accessory", "ref_id": row["id"], "slug": row["slug"], "title": row["name"],
                "subtitle": row["category"], "unit_price": row["price"], "qty": item.qty,
                "line_total": row["price"] * item.qty, "available": available, "stock": row["stock"],
                "image": f"/uploads/{row['image']}" if row["image"] else "", "icon": row["icon"],
            })

    subtotal = sum(l["line_total"] + sum(u["line_total"] for u in l.get("upgrades", [])) for l in lines)

    bundle_discount = 0
    if has_laptop and accessory_count >= BUNDLE_MIN_ACCESSORIES:
        bundle_discount = int(round(accessory_total * BUNDLE_DISCOUNT_RATE, -3))

    coupon_discount = 0
    coupon_message = ""
    coupon_code = ""
    if request.coupon:
        coupon, coupon_message = find_coupon(conn, request.coupon)
        if coupon:
            base = subtotal - bundle_discount
            if base < coupon["min_total"]:
                coupon_message = f"این کد برای خرید بالای {coupon['min_total']:,} تومان است."
            else:
                if coupon["kind"] == "percent":
                    coupon_discount = base * coupon["value"] // 100
                    if coupon["max_discount"]:
                        coupon_discount = min(coupon_discount, coupon["max_discount"])
                else:
                    coupon_discount = min(coupon["value"], base)
                coupon_code = coupon["code"]
                coupon_message = "کد تخفیف اعمال شد."

    method = SHIPPING_METHODS.get(request.shipping_method, SHIPPING_METHODS["courier"])
    shipping_cost = method["cost"]
    if request.shipping_method != "pickup" and subtotal >= FREE_SHIPPING_OVER:
        shipping_cost = 0

    total = max(0, subtotal - bundle_discount - coupon_discount + shipping_cost)
    return {
        "lines": lines,
        "problems": problems,
        "subtotal": subtotal,
        "bundle_discount": bundle_discount,
        "coupon_code": coupon_code,
        "coupon_discount": coupon_discount,
        "coupon_message": coupon_message,
        "shipping_method": request.shipping_method if request.shipping_method in SHIPPING_METHODS else "courier",
        "shipping_cost": shipping_cost,
        "free_shipping_over": FREE_SHIPPING_OVER,
        "total": total,
        "ok": bool(lines) and not problems,
    }
