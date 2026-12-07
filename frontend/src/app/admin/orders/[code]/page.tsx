"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ChevronRight, Loader2, MapPin, Phone, Printer, User } from "lucide-react";
import type { Order } from "@/lib/api";
import { adminFetch, faDateTime } from "@/lib/admin";
import { faDigits, faNumber, toman } from "@/lib/format";
import { Loading, Notice, PageTitle, StatusPill } from "@/components/admin/ui";

const NEXT_STEPS: Record<string, [string, string][]> = {
  pending_payment: [["processing", "تأیید پرداخت و آماده‌سازی"], ["cancelled", "لغو سفارش"]],
  payment_failed: [["processing", "تأیید پرداخت و آماده‌سازی"], ["cancelled", "لغو سفارش"]],
  pending_review: [["processing", "واریز تأیید شد"], ["payment_failed", "واریز تأیید نشد"], ["cancelled", "لغو سفارش"]],
  processing: [["shipped", "ارسال شد"], ["delivered", "تحویل حضوری شد"], ["cancelled", "لغو سفارش"]],
  shipped: [["delivered", "تحویل شد"], ["cancelled", "لغو و مرجوعی"]],
  delivered: [["cancelled", "مرجوعی (لغو و بازگشت به انبار)"]],
  cancelled: [],
};

export default function AdminOrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [note, setNote] = useState("");
  const [tracking, setTracking] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    adminFetch<Order>(`/orders/${code}`).then((o) => {
      setOrder(o);
      setAdminNote(o.admin_note);
      setTracking(o.tracking_code);
    }).catch((e) => setMessage({ kind: "error", text: e.message }));
  }, [code]);

  async function update(status: string) {
    if (status === "cancelled" && !confirm("سفارش لغو شود؟ کالاها دوباره به فروش گذاشته می‌شوند.")) return;
    setBusy(status);
    setMessage(null);
    try {
      const updated = await adminFetch<Order>(`/orders/${code}`, { method: "PUT", json: { status, note, tracking_code: tracking, admin_note: adminNote } });
      setOrder(updated);
      setNote("");
      setMessage({ kind: "success", text: `وضعیت به «${updated.status_label}» تغییر کرد.` });
    } catch (e) {
      setMessage({ kind: "error", text: (e as Error).message });
    }
    setBusy("");
  }

  if (!order) return message ? <Notice kind="error">{message.text}</Notice> : <Loading />;

  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ChevronRight className="size-4" /> سفارش‌ها</Link>
      <PageTitle
        title={`سفارش ${order.code}`}
        subtitle={`ثبت: ${faDateTime(order.created_at)}${order.paid_at ? ` · پرداخت: ${faDateTime(order.paid_at)}` : ""}`}
        actions={<>
          <StatusPill status={order.status} label={order.status_label} />
          <button type="button" onClick={() => window.print()} className="btn-secondary px-3 py-2"><Printer className="size-4" /> چاپ</button>
        </>}
      />
      {message && <div className="mb-4"><Notice kind={message.kind}>{message.text}</Notice></div>}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-4 font-bold">اقلام</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item, i) => (
                  <tr key={i}>
                    <td className={`py-3 ${item.kind === "upgrade" ? "pr-4 text-brand-600" : ""}`}>
                      {item.title}
                      {item.kind === "laptop" && <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">لپ‌تاپ</span>}
                    </td>
                    <td className="py-3 text-center text-slate-500">× {faNumber(item.qty)}</td>
                    <td className="py-3 text-left font-medium">{toman(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600"><span>جمع</span><span>{toman(order.subtotal)}</span></div>
              {order.bundle_discount > 0 && <div className="flex justify-between text-emerald-600"><span>تخفیف بسته‌ای</span><span>{toman(order.bundle_discount)}−</span></div>}
              {order.coupon_discount > 0 && <div className="flex justify-between text-emerald-600"><span>کوپن {order.coupon_code}</span><span>{toman(order.coupon_discount)}−</span></div>}
              <div className="flex justify-between text-slate-600"><span>ارسال ({order.shipping_label})</span><span>{toman(order.shipping_cost)}</span></div>
              <div className="flex justify-between pt-1 text-base font-bold"><span>مبلغ کل</span><span>{toman(order.total)}</span></div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-bold">تاریخچه</h2>
            <ol className="space-y-3">
              {order.events.map((event, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" />
                  <div>
                    <p className="text-slate-700">{event.note || event.status}</p>
                    <p className="text-[11px] text-slate-400">{faDateTime(event.created_at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card space-y-3 p-6 text-sm">
            <h2 className="font-bold">مشتری</h2>
            <p className="flex gap-2"><User className="size-4 text-slate-400" /> {order.customer_name}</p>
            <p className="flex gap-2"><Phone className="size-4 text-slate-400" /> <a href={`tel:${order.phone}`} className="ltr text-brand-600">{faDigits(order.phone)}</a></p>
            {order.address && <p className="flex gap-2 leading-6"><MapPin className="size-4 shrink-0 text-slate-400" /> {order.province}، {order.city}، {order.address} — کد پستی {faDigits(order.postal_code)}</p>}
            {order.note && <p className="rounded-lg bg-amber-50 p-3 text-amber-800">یادداشت مشتری: {order.note}</p>}
            <p className="text-slate-500">پرداخت: {order.payment_label}{order.payment_ref && <span className="ltr font-mono"> #{order.payment_ref}</span>}</p>
          </div>

          <div className="card space-y-3 p-6">
            <h2 className="font-bold">تغییر وضعیت</h2>
            {(NEXT_STEPS[order.status] ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">این سفارش بسته شده است.</p>
            ) : (
              <>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="توضیح برای مشتری (اختیاری)" className="field" />
                {order.status === "processing" && (
                  <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="کد رهگیری پست / نام پیک" className="field" />
                )}
                <div className="grid gap-2">
                  {NEXT_STEPS[order.status].map(([status, label]) => (
                    <button key={status} type="button" disabled={!!busy} onClick={() => update(status)}
                      className={status === "cancelled" ? "btn-secondary text-rose-600" : "btn-primary"}>
                      {busy === status && <Loader2 className="size-4 animate-spin" />} {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="card space-y-3 p-6">
            <h2 className="font-bold">یادداشت داخلی</h2>
            <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} rows={3} className="field resize-none" placeholder="فقط برای مدیران قابل مشاهده است" />
            <button type="button" className="btn-secondary w-full" disabled={!!busy} onClick={() => update(order.status)}>ذخیره‌ی یادداشت</button>
          </div>
        </div>
      </div>
    </>
  );
}
