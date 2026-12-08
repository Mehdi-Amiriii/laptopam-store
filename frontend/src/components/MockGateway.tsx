"use client";

// Test payment gateway. When the real merchant account (Zarinpal / Zibal ...)
// is active, the backend will return the bank's URL instead of /payment and
// verify the callback; this page is only for the demo flow.

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import { postJSON, type Order } from "@/lib/api";
import { recallOrderPhone } from "@/lib/store";
import { toman } from "@/lib/format";

export function MockGateway() {
  const router = useRouter();
  const code = useSearchParams().get("code") ?? "";
  const [order, setOrder] = useState<Order | null>(null);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState<"" | "ok" | "cancel">("");
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = recallOrderPhone(code);
    setPhone(saved);
    if (!saved) {
      router.replace(`/order/${code}`);
      return;
    }
    fetch(`/api/orders/${encodeURIComponent(code)}?phone=${encodeURIComponent(saved)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setOrder)
      .catch(() => setError("سفارش پیدا نشد."));
  }, [code, router]);

  async function finish(success: boolean) {
    setBusy(success ? "ok" : "cancel");
    try {
      await postJSON(`/api/orders/${encodeURIComponent(code)}/pay`, { phone, success });
      router.push(`/order/${code}?paid=${success ? 1 : 0}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy("");
    }
  }

  if (error) return <p className="card p-8 text-center text-rose-600">{error}</p>;
  if (!order) return <div className="grid h-80 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>;

  return (
    <div className="card overflow-hidden">
      <div className="bg-ink-950 p-6 text-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-bold"><ShieldCheck className="size-5 text-emerald-400" /> درگاه پرداخت</span>
          <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] text-amber-300">حالت آزمایشی</span>
        </div>
        <p className="mt-6 text-sm text-slate-400">مبلغ قابل پرداخت</p>
        <p className="mt-1 text-3xl font-bold">{toman(order.total)}</p>
        <p className="mt-2 text-xs text-slate-400">پذیرنده: خدمات لپ‌تاپ احمدی‌پور · سفارش <span className="ltr font-mono">{order.code}</span></p>
      </div>
      <div className="space-y-4 p-6">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          <CreditCard className="size-8 text-brand-500" />
          در نسخه‌ی نهایی، این صفحه همان درگاه بانکی (زرین‌پال، زیبال و…) است. اینجا نتیجه‌ی پرداخت را شبیه‌سازی کنید.
        </div>
        <button type="button" onClick={() => finish(true)} disabled={!!busy} className="btn-primary w-full py-4 text-base">
          {busy === "ok" ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-5" />}
          پرداخت موفق
        </button>
        <button type="button" onClick={() => finish(false)} disabled={!!busy} className="btn-secondary w-full">
          {busy === "cancel" && <Loader2 className="size-4 animate-spin" />}
          انصراف از پرداخت
        </button>
      </div>
    </div>
  );
}
