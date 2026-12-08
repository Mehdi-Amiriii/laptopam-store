// Shop identity and contact channels, in one place.

export const BRAND = {
  name: "لپ‌تاپم",
  latin: "Laptopam",
  fullName: "خدمات لپ‌تاپ احمدی‌پور",
  tagline: "لپ‌تاپ استوک با شناسنامه و گارانتی",
  phone: "09166180728",
  whatsapp: "989166180728",
  telegram: "https://t.me/laptopam",
  telegramHandle: "@laptopam",
  instagram: "https://www.instagram.com/ahmadiamin405",
  instagramHandle: "@ahmadiamin405",
  hours: "شنبه تا پنجشنبه، ۱۰ تا ۲۰",
  // Fill in once the shop address is final; empty values are hidden on the site.
  city: "",
  address: "",
  email: "",
} as const;

export const POST_TRACKING_URL = "https://tracking.post.ir/";

/** wa.me link, optionally with a pre-filled message. */
export function whatsappLink(text?: string) {
  return `https://wa.me/${BRAND.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const telLink = `tel:${BRAND.phone}`;
