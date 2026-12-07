"""Plain-language capability scores and the "laptop finder" ranking.

Scores are heuristic (0-100) and only meant to translate specs into
"how well does it handle X" for non-technical buyers.
"""

USAGES = {
    "office": "وب‌گردی و آفیس",
    "student": "دانشجویی و کلاس آنلاین",
    "programming": "برنامه‌نویسی",
    "design": "فتوشاپ و طراحی",
    "cad": "اتوکد و سه‌بعدی",
    "gaming": "بازی سبک",
}


def _clamp(value: float) -> int:
    return int(max(0, min(100, round(value))))


def cpu_score(laptop: dict) -> float:
    tier = laptop["cpu_tier"]
    gen = laptop["cpu_gen"]
    cores = laptop["cpu_cores"]
    return tier * 7 + max(0, gen - 5) * 5 + cores * 3


def capability_scores(laptop: dict) -> dict:
    cpu = cpu_score(laptop)
    ram = laptop["ram_gb"]
    ssd_bonus = 10 if laptop["storage_type"].upper().startswith(("SSD", "NVME")) else -15
    gpu = 30 if laptop["gpu_dedicated"] else 0

    return {
        "office": _clamp(45 + cpu * 0.5 + ram * 1.5 + ssd_bonus),
        "student": _clamp(40 + cpu * 0.45 + ram * 1.5 + ssd_bonus + (10 if laptop["weight_kg"] < 1.6 else 0)),
        "programming": _clamp(5 + cpu * 0.75 + ram * 2.2 + ssd_bonus),
        "design": _clamp(-15 + cpu * 0.7 + ram * 2.0 + gpu * 0.8 + ssd_bonus
                         + (8 if laptop["screen_res"] in ("FHD", "QHD", "4K") else -10)),
        "cad": _clamp(-35 + cpu * 0.75 + ram * 1.8 + gpu * 1.4 + ssd_bonus),
        "gaming": _clamp(-45 + cpu * 0.6 + ram * 1.2 + gpu * 1.9),
    }


def score_label(score: int) -> str:
    if score >= 80:
        return "عالی"
    if score >= 60:
        return "خوب"
    if score >= 40:
        return "قابل قبول"
    return "ضعیف"


def rank_for_finder(laptops: list[dict], usages: list[str], budget: int | None,
                    portable: bool, min_battery: int | None) -> list[dict]:
    """Rank available laptops for the quiz answers. Returns laptops with a
    `match` percentage and short human reasons."""
    usages = [u for u in usages if u in USAGES] or ["office"]
    ranked = []
    for laptop in laptops:
        scores = capability_scores(laptop)
        fit = sum(scores[u] for u in usages) / len(usages)
        reasons = []

        if budget:
            if laptop["price"] > budget * 1.1:
                continue
            if laptop["price"] <= budget:
                reasons.append("در محدوده‌ی بودجه‌ی شما")
            else:
                fit -= 8
                reasons.append("کمی بالاتر از بودجه")

        if portable:
            if laptop["weight_kg"] <= 1.4:
                fit += 8
                reasons.append(f"سبک و جمع‌وجور ({laptop['weight_kg']} کیلو)")
            elif laptop["weight_kg"] >= 2.0:
                fit -= 12

        if min_battery and laptop["battery_health"] < min_battery:
            fit -= 15
        elif laptop["battery_health"] >= 90:
            reasons.append(f"باتری {laptop['battery_health']}٪ سالم")

        best_usage = max(usages, key=lambda u: scores[u])
        reasons.insert(0, f"برای {USAGES[best_usage]}: {score_label(scores[best_usage])}")
        if laptop["grade"] == "A":
            reasons.append("ظاهر در حد نو (گرید A)")

        ranked.append({**laptop, "match": _clamp(fit), "reasons": reasons[:4], "scores": scores})

    ranked.sort(key=lambda item: (item["match"], -item["price"]), reverse=True)
    return ranked


def tradein_estimate(brand: str, age_years: int, tier: int, ram_gb: int, condition: str, works: bool) -> int:
    """Very rough trade-in estimate in toman (prototype formula)."""
    base = 18_000_000 + tier * 4_000_000 + ram_gb * 600_000
    base *= max(0.25, 1 - age_years * 0.11)
    base *= {"A": 1.0, "B": 0.85, "C": 0.65}.get(condition, 0.75)
    if brand.lower() in ("apple", "dell", "lenovo", "hp"):
        base *= 1.08
    if not works:
        base *= 0.35
    return int(round(base / 500_000) * 500_000)
