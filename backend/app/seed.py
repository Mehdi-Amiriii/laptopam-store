"""Sample stock for the prototype. Run:  python -m app.seed  (recreates data)."""
import json
import random
from datetime import date, timedelta

from .db import DB_PATH, init_db, session
from .pricing import QuoteRequest, CartItem, quote

CHECKS = [
    "کیبورد (همه کلیدها)", "تاچ‌پد و کلیک‌ها", "صفحه نمایش و پیکسل سوخته", "پورت‌های USB / HDMI",
    "وای‌فای و بلوتوث", "وب‌کم و میکروفون", "اسپیکر", "شارژر و پورت شارژ",
    "دمای پردازنده زیر بار", "سلامت حافظه (SMART)", "لولاها و بدنه", "تست استرس ۳۰ دقیقه‌ای",
]

# brand, model, cpu, tier, gen, cores, ram, ram_max, storage, type, gpu, dedicated,
# inch, res, touch, backlit, weight, color, price(M toman), new_price(M)
LAPTOPS = [
    ("Lenovo", "ThinkPad T480", "Core i5-8350U", 5, 8, 4, 8, 32, 256, "NVMe SSD", "Intel UHD 620", 0, 14, "FHD", 0, 1, 1.58, "#26282c", 38, 92),
    ("Lenovo", "ThinkPad X1 Carbon Gen 6", "Core i7-8650U", 7, 8, 4, 16, 16, 512, "NVMe SSD", "Intel UHD 620", 0, 14, "QHD", 0, 1, 1.13, "#1e1f22", 59, 140),
    ("Lenovo", "ThinkPad T490", "Core i7-8665U", 7, 8, 4, 16, 40, 512, "NVMe SSD", "Intel UHD 620", 0, 14, "FHD", 1, 1, 1.46, "#26282c", 54, 118),
    ("Dell", "Latitude 7490", "Core i7-8650U", 7, 8, 4, 16, 32, 256, "NVMe SSD", "Intel UHD 620", 0, 14, "FHD", 0, 1, 1.40, "#2f3238", 47, 105),
    ("Dell", "Latitude 5490", "Core i5-8250U", 5, 8, 4, 8, 32, 256, "SSD", "Intel UHD 620", 0, 14, "HD", 0, 0, 1.70, "#33363c", 32, 78),
    ("Dell", "Precision 5530", "Core i7-8850H", 7, 8, 6, 16, 32, 512, "NVMe SSD", "NVIDIA Quadro P1000", 1, 15.6, "FHD", 0, 1, 1.80, "#3b3f46", 86, 210),
    ("Dell", "XPS 13 9370", "Core i7-8550U", 7, 8, 4, 16, 16, 512, "NVMe SSD", "Intel UHD 620", 0, 13.3, "4K", 1, 1, 1.21, "#c9c4bd", 63, 150),
    ("HP", "EliteBook 840 G5", "Core i5-8350U", 5, 8, 4, 8, 32, 256, "NVMe SSD", "Intel UHD 620", 0, 14, "FHD", 0, 1, 1.48, "#b9bcc2", 36, 88),
    ("HP", "ZBook 15 G5", "Core i7-8750H", 7, 8, 6, 32, 128, 512, "NVMe SSD", "NVIDIA Quadro P2000", 1, 15.6, "FHD", 0, 1, 2.60, "#2b2d31", 95, 240),
    ("HP", "EliteBook 830 G6", "Core i5-8365U", 5, 8, 4, 8, 32, 256, "NVMe SSD", "Intel UHD 620", 0, 13.3, "FHD", 0, 1, 1.33, "#b9bcc2", 41, 95),
    ("Microsoft", "Surface Laptop 2", "Core i5-8250U", 5, 8, 4, 8, 8, 256, "SSD", "Intel UHD 620", 0, 13.5, "QHD", 1, 1, 1.25, "#8a8f98", 44, 110),
    ("Lenovo", "ThinkPad E14 Gen 2", "Ryzen 5 4500U", 5, 10, 6, 8, 24, 256, "NVMe SSD", "AMD Radeon", 0, 14, "FHD", 0, 1, 1.59, "#2a2b2f", 42, 85),
    ("Dell", "Latitude 7400", "Core i5-8365U", 5, 8, 4, 16, 32, 256, "NVMe SSD", "Intel UHD 620", 0, 14, "FHD", 0, 1, 1.36, "#2f3238", 45, 102),
    ("Apple", "MacBook Air 2019", "Core i5-8210Y", 5, 8, 2, 8, 8, 128, "SSD", "Intel UHD 617", 0, 13.3, "QHD", 0, 1, 1.25, "#d6d1ca", 48, 120),
]

GRADE_NOTES = {
    "A": "در حد نو؛ بدون خط و خش قابل مشاهده.",
    "B": "خط و خش‌های ریز و سطحی روی درب یا کف دستگاه؛ صفحه‌نمایش سالم.",
    "C": "آثار استفاده‌ی واضح روی بدنه؛ عملکرد کاملاً سالم.",
}

DESCRIPTIONS = {
    "Lenovo": "بدنه‌ی مقاوم تینک‌پد، کیبورد افسانه‌ای و قابلیت ارتقای آسان؛ انتخاب محبوب برنامه‌نویس‌ها و کارهای اداری.",
    "Dell": "سری بیزینسی دل با کیفیت ساخت بالا، پورت‌های کامل و پشتیبانی قطعات آسان در بازار ایران.",
    "HP": "الیت‌بوک‌ها و زدبوک‌های اچ‌پی با بدنه‌ی آلومینیومی و صفحه‌نمایش باکیفیت؛ شیک و قابل اعتماد.",
    "Apple": "سبک، بی‌صدا و با باتری خوب؛ مناسب کارهای روزمره، دانشجویی و طراحی سبک.",
    "Microsoft": "صفحه‌نمایش لمسی با نسبت ۳:۲ و طراحی مینیمال؛ عالی برای مطالعه و کارهای اداری.",
}

ACCESSORIES = [
    # slug, name, category, price, stock, compatible, icon, upgrade_kind
    ("ram-ddr4-8gb", "رم لپ‌تاپ DDR4 8GB 2666", "ارتقا", 1_450_000, 25, ["*"], "memory-stick", "ram"),
    ("ram-ddr4-16gb", "رم لپ‌تاپ DDR4 16GB 3200", "ارتقا", 2_900_000, 14, ["*"], "memory-stick", "ram"),
    ("ssd-nvme-512", "SSD NVMe 512GB", "ارتقا", 3_200_000, 18, ["*"], "hard-drive", "ssd"),
    ("ssd-nvme-1tb", "SSD NVMe 1TB", "ارتقا", 5_600_000, 9, ["*"], "hard-drive", "ssd"),
    ("charger-dell-65w", "شارژر اصلی Dell 65W", "شارژر", 1_250_000, 12, ["Dell"], "plug", ""),
    ("charger-lenovo-65w", "شارژر Lenovo 65W سرسوزنی/USB-C", "شارژر", 1_300_000, 10, ["Lenovo"], "plug", ""),
    ("charger-hp-65w", "شارژر HP 65W", "شارژر", 1_200_000, 8, ["HP"], "plug", ""),
    ("bag-15", "کیف لپ‌تاپ ضدآب ۱۵.۶ اینچ", "کیف", 950_000, 30, ["*"], "briefcase", ""),
    ("sleeve-14", "کاور اسلیو ۱۴ اینچ", "کیف", 620_000, 22, ["*"], "briefcase", ""),
    ("mouse-wireless", "موس وایرلس شارژی", "موس و کیبورد", 800_000, 40, ["*"], "mouse", ""),
    ("mouse-pad-xl", "پد موس بزرگ", "موس و کیبورد", 170_000, 35, ["*"], "square", ""),
    ("keyboard-wireless", "کیبورد وایرلس فارسی", "موس و کیبورد", 1_100_000, 15, ["*"], "keyboard", ""),
    ("cooling-pad", "کول‌پد ۲ فن", "لوازم جانبی", 780_000, 16, ["*"], "fan", ""),
    ("hub-usbc", "هاب USB-C هفت کاره", "کابل و تبدیل", 1_350_000, 12, ["*"], "usb", ""),
    ("hdmi-cable", "کابل HDMI فلت ۱.۵ متری", "کابل و تبدیل", 390_000, 50, ["*"], "cable", ""),
    ("hdd-box", "باکس هارد اکسترنال", "کابل و تبدیل", 750_000, 20, ["*"], "hard-drive", ""),
]


def slugify(brand: str, model: str, serial: str) -> str:
    base = f"{brand}-{model}".lower().replace(" ", "-")
    return f"{base}-{serial[-4:].lower()}"


def build_report(rng: random.Random, grade: str) -> list[dict]:
    report = []
    for check in CHECKS:
        status = "ok"
        note = ""
        if check == "لولاها و بدنه" and grade == "C":
            status, note = "warn", "آثار استفاده روی بدنه (بدون تأثیر در عملکرد)"
        elif check == "اسپیکر" and rng.random() < 0.12:
            status, note = "warn", "صدای کمی ضعیف‌تر از نو"
        report.append({"name": check, "status": status, "note": note})
    return report


def seed(reset: bool = True) -> None:
    if reset and DB_PATH.exists():
        DB_PATH.unlink()
    init_db()
    rng = random.Random(7)
    with session() as conn:
        for index, spec in enumerate(LAPTOPS):
            (brand, model, cpu, tier, gen, cores, ram, ram_max, storage, stype, gpu, dedicated,
             inch, res, touch, backlit, weight, color, price_m, new_m) = spec
            grade = rng.choices(["A", "B", "C"], weights=[4, 5, 2])[0]
            battery = rng.randint(78, 98) if grade != "C" else rng.randint(72, 88)
            serial = f"RT{2600 + index * 37}{rng.randint(10, 99)}"
            arrived = date.today() - timedelta(days=rng.randint(0, 20))
            conn.execute(
                """INSERT INTO laptops (slug, serial, brand, model, cpu, cpu_tier, cpu_gen, cpu_cores, ram_gb,
                    ram_max_gb, storage_gb, storage_type, gpu, gpu_dedicated, screen_inch, screen_res, touch,
                    backlit, weight_kg, grade, grade_notes, battery_health, battery_cycles, test_report, price,
                    new_price, warranty_months, color, arrived_at, description, featured)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (slugify(brand, model, serial), serial, brand, model, cpu, tier, gen, cores, ram, ram_max,
                 storage, stype, gpu, dedicated, inch, res, touch, backlit, weight, grade, GRADE_NOTES[grade],
                 battery, rng.randint(60, 420), json.dumps(build_report(rng, grade), ensure_ascii=False),
                 price_m * 1_000_000 - (1_000_000 if grade == "C" else 0), new_m * 1_000_000,
                 6 if grade == "A" else 3, color, arrived.isoformat(), DESCRIPTIONS.get(brand, ""),
                 1 if index in (1, 5, 6) else 0),
            )
        for slug, name, category, price, stock, compatible, icon, upgrade in ACCESSORIES:
            old_price = int(price * 1.15 / 10_000) * 10_000 if rng.random() < 0.35 else 0
            conn.execute(
                "INSERT INTO accessories (slug, name, category, description, price, old_price, stock, compatible,"
                " icon, upgrade_kind) VALUES (?,?,?,?,?,?,?,?,?,?)",
                (slug, name, category, f"{name} اورجینال با ۶ ماه گارانتی فروشگاه.",
                 price, old_price, stock, json.dumps(compatible), icon, upgrade),
            )
        conn.executemany(
            "INSERT INTO coupons (code, kind, value, min_total, max_discount, max_uses) VALUES (?,?,?,?,?,?)",
            [("WELCOME5", "percent", 5, 0, 2_000_000, 0), ("STUDENT", "fixed", 1_000_000, 30_000_000, 0, 100)],
        )
        seed_demo_orders(conn, rng)


def seed_demo_orders(conn, rng: random.Random) -> None:
    """A few past orders so the admin dashboard isn't empty in the demo."""
    customers = [("مریم احمدی", "09121234567", "تهران"), ("علی رضایی", "09351234567", "کرج"),
                 ("سارا محمدی", "09191234567", "تهران"), ("حسین کریمی", "09131234567", "اصفهان")]
    accessory_slugs = [row["slug"] for row in conn.execute("SELECT slug FROM accessories")]
    statuses = ["delivered", "delivered", "shipped", "processing", "pending_review", "delivered"]
    for index, status in enumerate(statuses):
        name, phone, city = customers[index % len(customers)]
        items = [CartItem(kind="accessory", slug=s, qty=1) for s in rng.sample(accessory_slugs, 2)]
        q = quote(conn, QuoteRequest(items=items, shipping_method="post" if city != "تهران" else "courier"))
        created = (date.today() - timedelta(days=12 - index * 2)).isoformat() + " 1{}:2{}:00".format(index, index)
        cur = conn.execute(
            """INSERT INTO orders (code, status, customer_name, phone, province, city, address, postal_code,
                   shipping_method, shipping_cost, payment_method, subtotal, total, paid_at, created_at, updated_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (f"RT-DEMO{100 + index}", status, name, phone, city, city, "خیابان نمونه، کوچه‌ی ۳، پلاک ۱۲",
             "1234567890", q["shipping_method"], q["shipping_cost"], "online" if status != "pending_review" else "card",
             q["subtotal"], q["total"], None if status == "pending_review" else created, created, created),
        )
        for line in q["lines"]:
            conn.execute(
                "INSERT INTO order_items (order_id, kind, ref_id, ref_slug, title, unit_price, qty, line_total)"
                " VALUES (?,?,?,?,?,?,?,?)",
                (cur.lastrowid, "accessory", line["ref_id"], line["slug"], line["title"], line["unit_price"],
                 1, line["line_total"]),
            )
        conn.execute("INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)",
                     (cur.lastrowid, "created", "سفارش ثبت شد", created))


if __name__ == "__main__":
    seed()
    print(f"Seeded {len(LAPTOPS)} laptops and {len(ACCESSORIES)} accessories into {DB_PATH}")
