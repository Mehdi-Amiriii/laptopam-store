// Support-ticket types and helpers shared by the customer and admin pages.

export type TicketStatus = "open" | "answered" | "customer_reply" | "closed";

export interface TicketSummary {
  code: string;
  subject: string;
  category: string;
  category_label: string;
  order_code: string;
  status: TicketStatus;
  status_label: string;
  created_at: string;
  updated_at: string;
  unread: number;
  username?: string;
  full_name?: string;
}

export interface TicketMessage {
  id: number;
  sender: "user" | "admin";
  body: string;
  attachments: string[];
  created_at: string;
}

export interface TicketDetail extends TicketSummary {
  messages: TicketMessage[];
  customer?: { username: string; full_name: string; email: string; phone: string; other_tickets: number };
}

export const TICKET_CATEGORIES: Record<string, string> = {
  order: "پیگیری سفارش",
  technical: "مشکل فنی دستگاه",
  warranty: "گارانتی و خدمات",
  pre_sale: "مشاوره‌ی خرید",
  payment: "پرداخت و مالی",
  other: "سایر",
};

export const TICKET_STATUS_STYLES: Record<TicketStatus, string> = {
  open: "bg-amber-50 text-amber-700 ring-amber-200",
  customer_reply: "bg-rose-50 text-rose-700 ring-rose-200",
  answered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  closed: "bg-slate-100 text-slate-500 ring-slate-200",
};

/** Customer-facing wording: from the customer's side "customer_reply" is just "waiting for support". */
export const CUSTOMER_STATUS_LABEL: Record<TicketStatus, string> = {
  open: "در انتظار پاسخ",
  customer_reply: "در انتظار پاسخ",
  answered: "پاسخ داده شد",
  closed: "بسته شده",
};

/** POST multipart form data and surface FastAPI's Persian error messages. */
export async function sendForm<T>(path: string, form: FormData): Promise<T> {
  const response = await fetch(path, { method: "POST", body: form, credentials: "same-origin" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail;
    throw new Error(
      typeof detail === "string" ? detail : response.status === 413 ? "حجم فایل‌ها زیاد است." : "اطلاعات واردشده را بررسی کنید.",
    );
  }
  return data as T;
}

export function faDateTime(value: string) {
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" });
}

/** "۵ دقیقه پیش" style relative time, falling back to a date after a week. */
export function timeAgo(value: string) {
  const date = new Date(value.replace(" ", "T"));
  const seconds = (Date.now() - date.getTime()) / 1000;
  if (Number.isNaN(seconds)) return value;
  const rtf = new Intl.RelativeTimeFormat("fa", { numeric: "auto" });
  if (seconds < 60) return "همین حالا";
  if (seconds < 3600) return rtf.format(-Math.round(seconds / 60), "minute");
  if (seconds < 86400) return rtf.format(-Math.round(seconds / 3600), "hour");
  if (seconds < 604800) return rtf.format(-Math.round(seconds / 86400), "day");
  return date.toLocaleDateString("fa-IR", { dateStyle: "medium" });
}
