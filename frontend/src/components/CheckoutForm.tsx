"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle, Banknote, Check, CreditCard, Loader2, Lock, LogIn, MapPin, Package, ShoppingBag, Store, Truck, User, Wallet,
} from "lucide-react";
import { postJSON, type ShopInfo } from "@/lib/api";
import { cartPayload, rememberOrder, useStore } from "@/lib/store";
import { useAuth, type Address } from "@/lib/auth";
import { PROVINCES } from "./account/AddressForm";
import { faNumber, toman } from "@/lib/format";
import { CartThumb } from "./CartDrawer";
import { CouponBox, SummaryRows } from "./OrderSummary";
import { useQuote } from "./useQuote";


const SHIPPING_ICONS: Record<string, typeof Truck> = { courier: Truck, post: Package, pickup: Store };
const PAYMENT_INFO: Record<string, { icon: typeof Truck; hint: string }> = {
  online: { icon: CreditCard, hint: "پرداخت امن با همه‌ی کارت‌های عضو شتاب" },
  card: { icon: Wallet, hint: "شماره کارت بعد از ثبت سفارش نمایش داده می‌شود" },
  cod: { icon: Banknote, hint: "پرداخت با کارتخوان هنگام تحویل (فقط پیک و حضوری)" },
};

function Step({ number, title, icon: Icon, children }: { number: number; title: string; icon: typeof User; children: React.ReactNode }) {
  return (
    <section className="card p-6">
      <h2 className="mb-5 flex items-center gap-3 text-lg font-bold text-ink-950">
        <span className="bg-brand-gradient grid size-8 place-items-center rounded-full text-sm text-white">{faNumber(number)}</span>
        <Icon className="size-5 text-slate-400" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({ selected, disabled, onClick, children }: {
  selected: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className={`relative flex w-full items-start gap-3 rounded-xl border p-4 text-right transition disabled:cursor-not-allowed disabled:opacity-40 ${
        selected ? "border-brand-500 bg-brand-50/60 ring-4 ring-brand-500/10" : "border-slate-200 hover:border-brand-200"
      }`}>
      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${selected ? "border-brand-500 bg-brand-500 text-white" : "border-slate-300"}`}>
        {selected && <Check className="size-3.5" />}
      </span>
      {children}
    </button>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, ready, clearCart } = useStore();
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<number | null>(null);
  const [saveAddress, setSaveAddress] = useState(true);
  const [info, setInfo] = useState<ShopInfo | null>(null);
  const [shipping, setShipping] = useState("courier");
  const [payment, setPayment] = useState("online");
  const [coupon, setCoupon] = useState(searchParams.get("coupon") ?? "");
  const [form, setForm] = useState({ name: "", phone: "", email: "", province: "", city: "", address: "", postal_code: "", note: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { quote, loading } = useQuote(shipping, coupon);

  useEffect(() => {
    fetch("/api/shop-info").then((r) => r.json()).then(setInfo).catch(() => {});
  }, []);

  useEffect(() => {
    if (payment === "cod" && shipping === "post") setPayment("online");
  }, [shipping, payment]);

  function applyAddress(address: Address) {
    setSelectedAddress(address.id);
    setForm((current) => ({
      ...current, province: address.province, city: address.city, address: address.address, postal_code: address.postal_code,
      name: current.name || address.receiver, phone: current.phone || address.phone,
    }));
  }

  // Logged-in customers: prefill contact details and saved addresses.
  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      name: current.name || user.full_name,
      phone: current.phone || user.phone,
      email: current.email || user.email,
    }));
    fetch("/api/account/addresses").then((r) => (r.ok ? r.json() : [])).then((list: Address[]) => {
      setAddresses(list);
      const preferred = list.find((a) => a.is_default) ?? list[0];
      if (preferred) applyAddress(preferred);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const result = await postJSON<{ code: string; payment_url: string | null }>("/api/orders", {
        items: cartPayload(cart),
        shipping_method: shipping,
        payment_method: payment,
        coupon,
        customer: form,
      });
      rememberOrder(result.code, form.phone);
      if (user && shipping !== "pickup" && selectedAddress === null && saveAddress) {
        await postJSON("/api/account/addresses", {
          title: "نشانی سفارش", receiver: form.name, phone: form.phone, province: form.province, city: form.city,
          address: form.address, postal_code: form.postal_code,
        }).catch(() => {});
      }
      clearCart();
      router.push(result.payment_url ?? `/order/${result.code}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (ready && cart.length === 0 && !submitting) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
        <ShoppingBag className="size-14 text-brand-300" />
        <h1 className="mt-4 text-xl font-bold text-ink-950">سبد خرید شما خالی است</h1>
        <Link href="/laptops" className="btn-primary mt-6">مشاهده‌ی لپ‌تاپ‌ها</Link>
      </div>
    );
  }

  const needsAddress = shipping !== "pickup";

  return (
    <form onSubmit={submit}>
      <h1 className="text-3xl font-bold text-ink-950">ثبت سفارش</h1>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><Lock className="size-4" /> اطلاعات شما فقط برای ارسال سفارش استفاده می‌شود.</p>

      {!user && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl2 border border-brand-100 bg-brand-50/60 p-4 text-sm text-brand-800">
          <LogIn className="size-5" />
          <span className="flex-1">حساب کاربری دارید؟ با ورود، اطلاعات و نشانی‌ها خودکار پر می‌شود و سفارش‌ها در حساب‌تان می‌ماند.</span>
          <Link href="/account/login?next=/checkout" className="btn-secondary px-4 py-2">ورود</Link>
          <Link href="/account/register?next=/checkout" className="text-brand-700 underline">ثبت‌نام</Link>
        </div>
      )}

      {error && (
        <div className="mt-6 flex gap-3 rounded-xl2 border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle className="size-5 shrink-0" /> {error}
        </div>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Step number={1} title="مشخصات گیرنده" icon={User}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className="field-label">نام و نام خانوادگی *</span>
                <input required minLength={3} value={form.name} onChange={set("name")} className="field" autoComplete="name" /></label>
              <label><span className="field-label">شماره موبایل *</span>
                <input required value={form.phone} onChange={set("phone")} className="field" inputMode="tel" placeholder="۰۹۱۲۳۴۵۶۷۸۹" autoComplete="tel" /></label>
              <label className="sm:col-span-2"><span className="field-label">ایمیل {user ? "" : "(اختیاری — برای دریافت فاکتور و وضعیت سفارش)"}</span>
                <input type="email" value={form.email} onChange={set("email")} className="field ltr" placeholder="you@gmail.com" autoComplete="email" /></label>
            </div>
          </Step>

          <Step number={2} title="روش ارسال" icon={Truck}>
            <div className="grid gap-3 sm:grid-cols-3">
              {info && Object.entries(info.shipping_methods).map(([key, method]) => {
                const Icon = SHIPPING_ICONS[key] ?? Truck;
                const free = key !== "pickup" && quote && quote.subtotal >= info.free_shipping_over;
                return (
                  <Choice key={key} selected={shipping === key} onClick={() => setShipping(key)}>
                    <span>
                      <Icon className="mb-2 size-6 text-brand-500" />
                      <span className="block text-sm font-bold text-ink-950">{method.label}</span>
                      <span className="mt-1 block text-xs text-slate-500">{method.eta}</span>
                      <span className="mt-2 block text-sm font-medium">
                        {method.cost === 0 || free ? <span className="text-emerald-600">رایگان</span> : toman(method.cost)}
                      </span>
                    </span>
                  </Choice>
                );
              })}
            </div>
          </Step>

          {needsAddress && (
            <Step number={3} title="نشانی تحویل" icon={MapPin}>
              {addresses.length > 0 && (
                <div className="mb-5 grid gap-2 sm:grid-cols-2">
                  {addresses.map((a) => (
                    <Choice key={a.id} selected={selectedAddress === a.id} onClick={() => applyAddress(a)}>
                      <span className="min-w-0 text-sm">
                        <span className="block font-bold text-ink-950">{a.title}</span>
                        <span className="line-clamp-2 text-xs leading-5 text-slate-500">{a.city}، {a.address}</span>
                      </span>
                    </Choice>
                  ))}
                  <Choice selected={selectedAddress === null} onClick={() => {
                    setSelectedAddress(null);
                    setForm((c) => ({ ...c, address: "", postal_code: "" }));
                  }}>
                    <span className="text-sm font-bold text-ink-950">نشانی جدید</span>
                  </Choice>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className="field-label">استان *</span>
                  <select required value={form.province} onChange={set("province")} className="field">
                    <option value="" disabled>انتخاب استان…</option>
                    {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                  </select></label>
                <label><span className="field-label">شهر *</span>
                  <input required value={form.city} onChange={(e) => { setSelectedAddress(null); set("city")(e); }} className="field" /></label>
                <label className="sm:col-span-2"><span className="field-label">نشانی کامل پستی *</span>
                  <textarea required minLength={10} rows={3} value={form.address} onChange={set("address")} className="field resize-none"
                    placeholder="خیابان، کوچه، پلاک، واحد" /></label>
                <label><span className="field-label">کد پستی ۱۰ رقمی *</span>
                  <input required value={form.postal_code} onChange={set("postal_code")} className="field ltr text-right" inputMode="numeric" /></label>
                <label><span className="field-label">توضیحات (اختیاری)</span>
                  <input value={form.note} onChange={set("note")} className="field" placeholder="مثلاً زنگ واحد ۲ خراب است" /></label>
                {user && selectedAddress === null && (
                  <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                    <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="size-4 accent-brand-500" />
                    این نشانی در حساب کاربری‌ام ذخیره شود
                  </label>
                )}
              </div>
            </Step>
          )}

          <Step number={needsAddress ? 4 : 3} title="روش پرداخت" icon={CreditCard}>
            <div className="space-y-3">
              {info && Object.entries(info.payment_methods).map(([key, label]) => {
                const { icon: Icon, hint } = PAYMENT_INFO[key] ?? PAYMENT_INFO.online;
                const disabled = key === "cod" && shipping === "post";
                return (
                  <Choice key={key} selected={payment === key} disabled={disabled} onClick={() => setPayment(key)}>
                    <Icon className="size-6 shrink-0 text-brand-500" />
                    <span>
                      <span className="block text-sm font-bold text-ink-950">{label}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>
                    </span>
                  </Choice>
                );
              })}
            </div>
          </Step>
        </div>

        <aside className="card space-y-5 p-6 lg:sticky lg:top-40">
          <h2 className="font-bold text-ink-950">خلاصه‌ی سفارش</h2>
          <ul className="max-h-64 space-y-3 overflow-y-auto">
            {cart.map((item) => (
              <li key={item.slug} className="flex items-center gap-3">
                <CartThumb item={item} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink-950">{item.title}</p>
                  <p className="text-xs text-slate-500">{faNumber(item.qty)} عدد{item.upgrades.length ? ` · ${faNumber(item.upgrades.length)} ارتقا` : ""}</p>
                </div>
                <span className="text-sm font-medium">{toman((item.price + item.extrasPrice) * item.qty)}</span>
              </li>
            ))}
          </ul>
          {quote && quote.problems.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">
              {quote.problems.join(" ")} <Link href="/cart" className="font-bold underline">اصلاح سبد</Link>
            </div>
          )}
          <CouponBox value={coupon} onApply={setCoupon} message={coupon ? quote?.coupon_message ?? "" : ""} applied={!!quote?.coupon_code} />
          <SummaryRows quote={quote} loading={loading} />
          <button type="submit" disabled={submitting || !quote?.ok} className="btn-primary w-full py-4 text-base">
            {submitting ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-5" />}
            {payment === "online" ? "پرداخت و ثبت سفارش" : "ثبت نهایی سفارش"}
          </button>
          <p className="text-center text-[11px] leading-5 text-slate-400">
            با ثبت سفارش، <Link href="/policies#terms" className="underline">قوانین فروشگاه</Link> را می‌پذیرید.
          </p>
        </aside>
      </div>
    </form>
  );
}
