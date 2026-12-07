"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import {
  AlertTriangle, CheckCircle2, Circle, Copy, CreditCard, Loader2, MapPin, PackageCheck, Phone, RotateCcw, Truck, XCircle,
} from "lucide-react";
import { SHOP_PHONE, postJSON, type Order } from "@/lib/api";
import { rememberOrder, recallOrderPhone } from "@/lib/store";
import { faDigits, faNumber, toman } from "@/lib/format";

const FLOW = ["created", "processing", "shipped", "delivered"] as const;
const FLOW_LABELS: Record<string, string> = {
  created: "ثبت سفارش",
  processing: "آماده‌سازی",
  shipped: "ارسال",
  delivered: "تحویل",
};

function faDate(value: string) {
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" });
}

function Timeline({ order }: { order: Order }) {
  const reachedIndex = order.status === "delivered" ? 3 : order.status === "shipped" ? 2 : order.status === "processing" ? 1 : 0;
  if (order.status === "cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-xl2 bg-rose-50 p-4 text-rose-700">
        <XCircle className="size-6" /> این سفارش لغو شده است و مبلغ پرداختی (در صورت پرداخت) طی ۷۲ ساعت بازگردانده می‌شود.
      </div>
    );
  }
  return (
    <ol className="grid grid-cols-4">
      {FLOW.map((step, index) => {
        const done = index <= reachedIndex;
        return (
          <li key={step} className="relative flex flex-col items-center gap-2 text-center">
            {index > 0 && (
              <span className={`absolute left-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${index <= reachedIndex ? "bg-emerald-500" : "bg-slate-200"}`} />
            )}
            <span className={`relative grid size-8 place-items-center rounded-full ${done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"}`}>
              {done ? <CheckCircle2 className="size-5" /> : <Circle className="size-4" />}
            </span>
            <span className={`text-xs ${done ? "font-medium text-ink-950" : "text-slate-400"}`}>{FLOW_LABELS[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}

function PhoneGate({ onSubmit, error }: { onSubmit: (phone: string) => void; error: string }) {
  const [phone, setPhone] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(phone); }} className="card mx-auto max-w-md space-y-4 p-8 text-center">
      <PackageCheck className="mx-auto size-12 text-brand-500" />
      <h1 className="text-xl font-bold text-ink-950">برای مشاهده‌ی سفارش، شماره موبایل را وارد کنید</h1>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="۰۹۱۲۳۴۵۶۷۸۹" className="field text-center" />
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button type="submit" className="btn-primary w-full">نمایش سفارش</button>
    </form>
  );
}

function CardToCard({ order, phone, onUpdated }: { order: Order; phone: string; onUpdated: (o: Order) => void }) {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const card = order.card_to_card!;
  return (
    <div className="card space-y-4 border-brand-200 bg-brand-50/40 p-6">
      <h2 className="flex items-center gap-2 font-bold text-ink-950"><CreditCard className="size-5 text-brand-500" /> پرداخت کارت به کارت</h2>
      <p className="text-sm leading-7 text-slate-600">
        مبلغ <b>{toman(order.total)}</b> را به کارت زیر واریز کنید و شماره‌ی پیگیری را ثبت کنید. سفارش پس از تأیید واریز ارسال می‌شود.
      </p>
      <div className="flex items-center justify-between rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <div>
          <div className="ltr text-lg font-bold tracking-widest text-ink-950">{faDigits(card.number)}</div>
          <div className="text-xs text-slate-500">{card.owner} · {card.bank}</div>
        </div>
        <button type="button" onClick={() => navigator.clipboard?.writeText(card.number.replace(/-/g, ""))} className="btn-secondary px-3 py-2 text-xs">
          <Copy className="size-4" /> کپی
        </button>
      </div>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            onUpdated(await postJSON<Order>(`/api/orders/${order.code}/card-receipt`, { phone, reference }));
          } catch (err) {
            setError((err as Error).message);
          }
          setBusy(false);
        }}
      >
        <input value={reference} onChange={(e) => setReference(e.target.value)} required placeholder="شماره پیگیری / ۴ رقم آخر کارت مبدأ" className="field flex-1" />
        <button type="submit" disabled={busy} className="btn-primary">{busy && <Loader2 className="size-4 animate-spin" />}ثبت رسید</button>
      </form>
      {error && <p className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}

export function OrderView({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [state, setState] = useState<"loading" | "gate" | "ready">("loading");
  const [error, setError] = useState("");
  const paidFlag = searchParams.get("paid");

  const load = useCallback(async (candidate: string) => {
    setState("loading");
    const response = await fetch(`/api/orders/${encodeURIComponent(code)}?phone=${encodeURIComponent(candidate)}`);
    if (response.ok) {
      setOrder(await response.json());
      setPhone(candidate);
      rememberOrder(code, candidate);
      setState("ready");
    } else {
      setError("سفارشی با این کد و شماره موبایل پیدا نشد.");
      setState("gate");
    }
  }, [code]);

  useEffect(() => {
    const initial = searchParams.get("phone") || recallOrderPhone(code);
    if (initial) {
      load(initial);
      return;
    }
    // Logged-in customers can open their own orders without the phone number.
    fetch(`/api/account/orders/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Order) => {
        setOrder(data);
        setPhone(data.phone);
        setState("ready");
      })
      .catch(() => setState("gate"));
  }, [code, load, searchParams]);

  if (state === "loading") return <div className="grid h-96 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>;
  if (state === "gate" || !order) return <PhoneGate onSubmit={load} error={error} />;

  const awaitingOnline = order.payment_method === "online" && ["pending_payment", "payment_failed"].includes(order.status);
  const awaitingCard = order.payment_method === "card" && ["pending_payment", "payment_failed"].includes(order.status);
  const success = ["processing", "shipped", "delivered", "pending_review"].includes(order.status);

  return (
    <div className="space-y-6">
      {/* Headline */}
      <div className={`card overflow-hidden p-8 text-center ${success ? "bg-gradient-to-b from-emerald-50 to-white" : ""}`}>
        {success ? (
          <CheckCircle2 className="mx-auto size-16 text-emerald-500" />
        ) : order.status === "cancelled" ? (
          <XCircle className="mx-auto size-16 text-rose-500" />
        ) : (
          <AlertTriangle className="mx-auto size-16 text-amber-500" />
        )}
        <h1 className="mt-4 text-2xl font-bold text-ink-950">
          {paidFlag === "1" && success ? "پرداخت موفق بود؛ سفارش شما ثبت شد!" : order.status_label}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          کد سفارش: <span className="ltr font-mono font-bold text-ink-950">{order.code}</span> · {faDate(order.created_at)}
        </p>
        {awaitingOnline && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <p className="text-sm text-slate-600">
              {order.status === "payment_failed" ? "پرداخت انجام نشد. " : ""}کالاهای این سفارش تا ۲ ساعت برای شما نگه داشته می‌شوند.
            </p>
            <Link href={`/payment?code=${order.code}`} className="btn-primary"><RotateCcw className="size-4" /> پرداخت دوباره</Link>
          </div>
        )}
        {order.status === "pending_review" && (
          <p className="mt-4 text-sm text-slate-600">رسید شما ثبت شد؛ پس از تأیید واریز (معمولاً کمتر از ۲ ساعت کاری) سفارش ارسال می‌شود.</p>
        )}
        {order.tracking_code && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2 text-sm text-brand-700">
            <Truck className="size-4" /> کد رهگیری مرسوله: <span className="ltr font-mono font-bold">{order.tracking_code}</span>
          </p>
        )}
      </div>

      {awaitingCard && <CardToCard order={order} phone={phone} onUpdated={setOrder} />}

      <div className="card p-6"><Timeline order={order} /></div>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="card p-6">
          <h2 className="mb-4 font-bold text-ink-950">اقلام سفارش</h2>
          <ul className="divide-y divide-slate-100">
            {order.items.map((item, index) => (
              <li key={index} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className={item.kind === "upgrade" ? "pr-4 text-brand-600" : "text-ink-950"}>
                  {item.title} {item.qty > 1 && <span className="text-slate-400">× {faNumber(item.qty)}</span>}
                </span>
                <span className="shrink-0 font-medium">{toman(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-600"><span>جمع کالاها</span><span>{toman(order.subtotal)}</span></div>
            {order.bundle_discount > 0 && <div className="flex justify-between text-emerald-600"><span>تخفیف بسته‌ای</span><span>{toman(order.bundle_discount)}−</span></div>}
            {order.coupon_discount > 0 && <div className="flex justify-between text-emerald-600"><span>کد تخفیف {order.coupon_code}</span><span>{toman(order.coupon_discount)}−</span></div>}
            <div className="flex justify-between text-slate-600"><span>ارسال</span><span>{order.shipping_cost ? toman(order.shipping_cost) : "رایگان"}</span></div>
            <div className="flex justify-between pt-2 text-base font-bold text-ink-950"><span>مبلغ کل</span><span>{toman(order.total)}</span></div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card space-y-3 p-5 text-sm">
            <h2 className="font-bold text-ink-950">ارسال و پرداخت</h2>
            <p className="flex gap-2 text-slate-600"><Truck className="size-4 shrink-0 text-brand-500" /> {order.shipping_label}</p>
            {order.address && (
              <p className="flex gap-2 leading-6 text-slate-600"><MapPin className="size-4 shrink-0 text-brand-500" /> {order.province}، {order.city}، {order.address}</p>
            )}
            <p className="flex gap-2 text-slate-600"><CreditCard className="size-4 shrink-0 text-brand-500" /> {order.payment_label}
              {order.payment_ref && <span className="ltr font-mono text-xs text-slate-400">#{order.payment_ref}</span>}</p>
          </div>
          <div className="card space-y-2 p-5 text-sm">
            <h2 className="font-bold text-ink-950">تاریخچه</h2>
            {order.events.map((event, index) => (
              <div key={index} className="border-r-2 border-brand-200 pr-3">
                <p className="text-slate-700">{event.note || event.status}</p>
                <p className="text-[11px] text-slate-400">{faDate(event.created_at)}</p>
              </div>
            ))}
          </div>
          <a href={`tel:${SHOP_PHONE.replace(/-/g, "")}`} className="btn-secondary w-full">
            <Phone className="size-4" /> پشتیبانی سفارش: <span className="ltr">{faDigits(SHOP_PHONE)}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
