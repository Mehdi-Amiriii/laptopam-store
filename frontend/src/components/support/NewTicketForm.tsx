"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { TICKET_CATEGORIES, sendForm } from "@/lib/tickets";
import { ReplyBox } from "./TicketThread";

interface OrderOption {
  code: string;
  status_label: string;
  items: string[];
}

export function NewTicketForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading } = useAuth();
  const presetOrder = (params.get("order") ?? "").toUpperCase();
  const [orders, setOrders] = useState<OrderOption[]>([]);
  const [category, setCategory] = useState(presetOrder ? "order" : "technical");
  const [orderCode, setOrderCode] = useState(presetOrder);

  useEffect(() => {
    if (!loading && !user) router.replace(`/account/login?next=${encodeURIComponent("/support/new" + (presetOrder ? `?order=${presetOrder}` : ""))}`);
  }, [loading, user, router, presetOrder]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/account/orders").then((r) => (r.ok ? r.json() : [])).then(setOrders);
  }, [user]);

  if (loading || !user) return <Loader2 className="mx-auto my-20 size-8 animate-spin text-brand-500" />;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/support" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600">
        <ChevronRight className="size-4" /> تیکت‌های من
      </Link>
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-ink-950">ثبت تیکت جدید</h1>
        <p className="mt-1 text-sm text-slate-500">هرچه دقیق‌تر توضیح بدهید (و اگر لازم است عکس بفرستید)، سریع‌تر به نتیجه می‌رسیم.</p>
        <div className="mt-6">
          <ReplyBox
            minRows={6}
            submitLabel="ثبت تیکت"
            placeholder="مشکل یا سؤال خود را کامل بنویسید…"
            fields={
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="field-label">موضوع *</span>
                  <input name="subject" required minLength={3} maxLength={120} className="field" placeholder="مثلاً: صدای فن بعد از خرید" />
                </label>
                <label>
                  <span className="field-label">دسته‌بندی</span>
                  <select name="category" value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                    {Object.entries(TICKET_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
                <label>
                  <span className="field-label">مربوط به سفارش (اختیاری)</span>
                  <select name="order_code" value={orderCode} onChange={(e) => setOrderCode(e.target.value)} className="field">
                    <option value="">— هیچ‌کدام —</option>
                    {presetOrder && !orders.some((o) => o.code === presetOrder) && <option value={presetOrder}>{presetOrder}</option>}
                    {orders.map((order) => (
                      <option key={order.code} value={order.code}>
                        {order.code} · {order.items[0] ?? ""} ({order.status_label})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            }
            onSend={async (form) => {
              const { code } = await sendForm<{ code: string }>("/api/tickets", form);
              router.push(`/support/${code}?created=1`);
            }}
          />
        </div>
      </div>
    </div>
  );
}
