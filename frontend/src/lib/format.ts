const numberFormat = new Intl.NumberFormat("fa-IR");

/** 45000000 -> "۴۵٬۰۰۰٬۰۰۰" */
export function faNumber(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(n) ? numberFormat.format(n) : String(value);
}

/** 45000000 -> "۴۵٬۰۰۰٬۰۰۰ تومان" */
export function toman(value: number): string {
  return `${faNumber(value)} تومان`;
}

/** 45000000 -> "۴۵ میلیون" */
export function tomanShort(value: number): string {
  if (value >= 1_000_000) {
    const millions = Math.round(value / 100_000) / 10;
    return `${faNumber(millions)} میلیون`;
  }
  return faNumber(value);
}

export function faDigits(text: string | number): string {
  return String(text).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export const GRADE_INFO = {
  A: { label: "در حد نو", color: "bg-grade-a", text: "text-grade-a", ring: "ring-grade-a/30" },
  B: { label: "خیلی تمیز", color: "bg-grade-b", text: "text-grade-b", ring: "ring-grade-b/30" },
  C: { label: "اقتصادی", color: "bg-grade-c", text: "text-grade-c", ring: "ring-grade-c/30" },
} as const;

export function daysAgoLabel(isoDate: string): string {
  const days = Math.floor((Date.now() - new Date(isoDate).getTime()) / 86_400_000);
  if (days <= 0) return "امروز رسید";
  if (days === 1) return "دیروز رسید";
  if (days < 7) return `${faNumber(days)} روز پیش رسید`;
  return "";
}
