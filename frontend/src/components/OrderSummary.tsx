"use client";

import { Loader2, TicketPercent } from "lucide-react";
import { useState } from "react";
import type { Quote } from "@/lib/api";
import { toman } from "@/lib/format";

export function CouponBox({ value, onApply, message, applied }: {
  value: string; onApply: (code: string) => void; message: string; applied: boolean;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <TicketPercent className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value.toUpperCase())}
            placeholder="کد تخفیف"
            className="field pr-9 font-mono placeholder:font-sans"
          />
        </div>
        <button type="button" onClick={() => onApply(applied ? "" : draft.trim())} className="btn-secondary px-4">
          {applied ? "حذف" : "اعمال"}
        </button>
      </div>
      {message && (
        <p className={`mt-1.5 text-xs ${applied ? "text-emerald-600" : "text-rose-600"}`}>{message}</p>
      )}
    </div>
  );
}

export function SummaryRows({ quote, loading }: { quote: Quote | null; loading: boolean }) {
  if (!quote) {
    return <div className="flex h-32 items-center justify-center"><Loader2 className="size-6 animate-spin text-brand-500" /></div>;
  }
  return (
    <div className={`space-y-2.5 text-sm transition-opacity ${loading ? "opacity-60" : ""}`}>
      <div className="flex justify-between text-slate-600"><span>جمع کالاها</span><span>{toman(quote.subtotal)}</span></div>
      {quote.bundle_discount > 0 && (
        <div className="flex justify-between text-emerald-600"><span>تخفیف خرید بسته‌ای</span><span>{toman(quote.bundle_discount)}−</span></div>
      )}
      {quote.coupon_discount > 0 && (
        <div className="flex justify-between text-emerald-600">
          <span>کد تخفیف <span className="ltr font-mono text-xs">{quote.coupon_code}</span></span>
          <span>{toman(quote.coupon_discount)}−</span>
        </div>
      )}
      <div className="flex justify-between text-slate-600">
        <span>هزینه‌ی ارسال</span>
        <span>{quote.shipping_cost === 0 ? <b className="text-emerald-600">رایگان</b> : toman(quote.shipping_cost)}</span>
      </div>
      <div className="flex items-end justify-between border-t border-slate-100 pt-3">
        <span className="font-medium text-ink-950">مبلغ قابل پرداخت</span>
        <span key={quote.total} className="animate-fade-up text-xl font-bold text-ink-950">{toman(quote.total)}</span>
      </div>
    </div>
  );
}
