"use client";

// Browser helper for the admin API. The session lives in an HttpOnly cookie
// set by FastAPI; on 401 we bounce to the login page.

export class AdminError extends Error {}

export async function adminFetch<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const response = await fetch(`/api/admin${path}`, {
    credentials: "same-origin",
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (response.status === 401 && !path.startsWith("/login")) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
      window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
    throw new AdminError("ابتدا وارد شوید.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail;
    throw new AdminError(
      typeof detail === "string" ? detail : Array.isArray(detail) ? "برخی فیلدها نامعتبرند؛ مقادیر را بررسی کنید." : "خطا در ارتباط با سرور",
    );
  }
  return data as T;
}

export const STATUS_STYLES: Record<string, string> = {
  pending_payment: "bg-amber-50 text-amber-700 ring-amber-200",
  payment_failed: "bg-rose-50 text-rose-700 ring-rose-200",
  pending_review: "bg-violet-50 text-violet-700 ring-violet-200",
  processing: "bg-sky-50 text-sky-700 ring-sky-200",
  shipped: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 ring-slate-200",
};

export function faDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" });
}
