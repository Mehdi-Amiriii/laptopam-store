"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowLeft, ShieldCheck, ShoppingBag, Store, Trash2, Truck } from "lucide-react";
import { useStore } from "@/lib/store";
import { faNumber, toman } from "@/lib/format";
import { CartThumb, QtyStepper } from "@/components/CartDrawer";
import { CouponBox, SummaryRows } from "@/components/OrderSummary";
import { useQuote } from "@/components/useQuote";

export default function CartPage() {
  const { cart, ready, clearCart } = useStore();
  const [coupon, setCoupon] = useState("");
  const { quote, loading } = useQuote("courier", coupon);

  if (ready && cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-brand-50 text-brand-400"><ShoppingBag className="size-12" /></span>
        <h1 className="mt-6 text-2xl font-bold text-ink-950">سبد خرید شما خالی است</h1>
        <p className="mt-2 text-sm text-slate-500">لپ‌تاپ‌های تست‌شده با شناسنامه، منتظر شما هستند.</p>
        <div className="mt-8 flex gap-3">
          <Link href="/laptops" className="btn-primary">لپ‌تاپ‌ها</Link>
          <Link href="/accessories" className="btn-secondary">لوازم جانبی</Link>
        </div>
      </div>
    );
  }

  const lineFor = (slug: string) => quote?.lines.find((line) => line.slug === slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-ink-950">سبد خرید <span className="text-lg font-normal text-slate-400">({faNumber(cart.length)} کالا)</span></h1>
        {cart.length > 0 && (
          <button type="button" onClick={clearCart} className="flex items-center gap-1 text-sm text-slate-500 hover:text-rose-600">
            <Trash2 className="size-4" /> خالی کردن سبد
          </button>
        )}
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {quote && quote.problems.length > 0 && (
            <div className="flex gap-3 rounded-xl2 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle className="size-5 shrink-0" />
              <ul className="space-y-1">{quote.problems.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          )}
          <ul className="card divide-y divide-slate-100">
            {cart.map((item) => {
              const line = lineFor(item.slug);
              const unavailable = line && !line.available;
              return (
                <li key={item.slug} className={`flex gap-4 p-5 ${unavailable ? "bg-rose-50/50" : ""}`}>
                  <Link href={item.kind === "laptop" ? `/laptops/${item.slug}` : `/accessories/${item.slug}`}>
                    <CartThumb item={item} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={item.kind === "laptop" ? `/laptops/${item.slug}` : `/accessories/${item.slug}`}
                      className="font-bold text-ink-950 hover:text-brand-600">{item.title}</Link>
                    {line?.subtitle && <p className="mt-0.5 text-xs text-slate-500">{line.subtitle}</p>}
                    {line?.upgrades?.map((up) => (
                      <p key={up.slug} className="mt-1 text-xs text-brand-600">{up.title} — {toman(up.unit_price)}</p>
                    ))}
                    {unavailable && <p className="mt-1 text-xs font-medium text-rose-600">ناموجود — لطفاً از سبد حذف کنید</p>}
                    <div className="mt-3 flex items-center justify-between">
                      <QtyStepper item={item} />
                      <span className="font-bold text-ink-950">
                        {toman(line ? line.line_total + (line.upgrades?.reduce((s, u) => s + u.line_total, 0) ?? 0) : (item.price + item.extrasPrice) * item.qty)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: Truck, text: "ارسال رایگان بالای ۴۰ میلیون" },
              { icon: Store, text: "امکان تست حضوری قبل از خرید" },
              { icon: ShieldCheck, text: "گارانتی فروشگاه روی همه‌ی لپ‌تاپ‌ها" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs text-slate-600 ring-1 ring-slate-200/70">
                <Icon className="size-5 text-brand-500" /> {text}
              </div>
            ))}
          </div>
        </div>

        <aside className="card space-y-5 p-6 lg:sticky lg:top-40">
          <CouponBox value={coupon} onApply={setCoupon} message={coupon ? quote?.coupon_message ?? "" : ""} applied={!!quote?.coupon_code} />
          <SummaryRows quote={quote} loading={loading} />
          <p className="text-[11px] leading-5 text-slate-400">هزینه‌ی ارسال بر اساس پیک درون‌شهری تخمین زده شده؛ روش ارسال را در مرحله‌ی بعد انتخاب می‌کنید.</p>
          <Link
            href={`/checkout${coupon ? `?coupon=${encodeURIComponent(coupon)}` : ""}`}
            aria-disabled={!quote?.ok}
            className={`btn-primary w-full py-3.5 text-base ${quote?.ok ? "" : "pointer-events-none opacity-50"}`}
          >
            ادامه‌ی فرایند خرید <ArrowLeft className="size-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
