"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2, ChevronLeft, Headset, KeyRound, Loader2, LogOut, MailWarning, MapPin, Package, Pencil, Plus, Save, Star, Trash2,
  UserRound,
} from "lucide-react";
import { postJSON } from "@/lib/api";
import { useAuth, type Address, type User } from "@/lib/auth";
import { faDigits, toman } from "@/lib/format";
import { AddressForm } from "./AddressForm";
import { PasswordHint } from "./AuthCard";
import { PasswordInput } from "./PasswordInput";

const TABS = [
  { key: "orders", label: "سفارش‌های من", icon: Package },
  { key: "profile", label: "اطلاعات حساب", icon: UserRound },
  { key: "addresses", label: "نشانی‌ها", icon: MapPin },
  { key: "security", label: "رمز عبور", icon: KeyRound },
] as const;

const STATUS_STYLES: Record<string, string> = {
  pending_payment: "bg-amber-50 text-amber-700",
  payment_failed: "bg-rose-50 text-rose-700",
  pending_review: "bg-violet-50 text-violet-700",
  processing: "bg-sky-50 text-sky-700",
  shipped: "bg-indigo-50 text-indigo-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-500",
};

interface OrderSummary {
  code: string; status: string; status_label: string; total: number; created_at: string; items: string[];
}

function faDate(value: string) {
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("fa-IR", { dateStyle: "medium" });
}

function Orders() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  useEffect(() => {
    fetch("/api/account/orders").then((r) => (r.ok ? r.json() : [])).then(setOrders);
  }, []);
  if (!orders) return <Loader2 className="mx-auto my-16 size-8 animate-spin text-brand-500" />;
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <Package className="size-12 text-brand-300" />
        <p className="font-bold text-ink-950">هنوز سفارشی ثبت نکرده‌اید</p>
        <Link href="/laptops" className="btn-primary mt-2">شروع خرید</Link>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-slate-100">
      {orders.map((order) => (
        <li key={order.code}>
          <Link href={`/order/${order.code}`} className="group flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="ltr font-mono font-bold text-ink-950">{order.code}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs ${STATUS_STYLES[order.status] ?? "bg-slate-100"}`}>{order.status_label}</span>
              </div>
              <p className="mt-1 truncate text-sm text-slate-500">{order.items.join("، ")}</p>
            </div>
            <div className="text-left text-sm">
              <div className="font-bold text-ink-950">{toman(order.total)}</div>
              <div className="text-xs text-slate-400">{faDate(order.created_at)}</div>
            </div>
            <ChevronLeft className="size-5 text-slate-300 transition group-hover:-translate-x-1 group-hover:text-brand-500" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Profile({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [form, setForm] = useState({ full_name: user.full_name, phone: user.phone, email: user.email });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          const data = await postJSON<{ user: User }>("/api/account/profile", form, "PUT");
          setUser(data.user);
          setMessage({ ok: true, text: data.user.email !== user.email ? "ذخیره شد. لینک تأیید به ایمیل جدید ارسال شد." : "اطلاعات ذخیره شد." });
        } catch (err) {
          setMessage({ ok: false, text: (err as Error).message });
        }
        setBusy(false);
      }}
    >
      <label><span className="field-label">نام کاربری</span><input value={user.username} disabled className="field ltr bg-slate-50 text-slate-500" /></label>
      <label><span className="field-label">نام و نام خانوادگی</span><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="field" /></label>
      <label><span className="field-label">ایمیل</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field ltr" /></label>
      <label><span className="field-label">شماره موبایل</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" className="field" placeholder="برای تکمیل خودکار فرم خرید" /></label>
      {message && <p className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{message.text}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-fit">{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} ذخیره</button>
    </form>
  );
}

function Addresses() {
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const load = useCallback(() => fetch("/api/account/addresses").then((r) => r.json()).then(setAddresses), []);
  useEffect(() => { load(); }, [load]);
  if (!addresses) return <Loader2 className="mx-auto my-16 size-8 animate-spin text-brand-500" />;

  if (editing) {
    return <AddressForm initial={editing === "new" ? undefined : editing} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />;
  }
  return (
    <div className="space-y-3">
      {addresses.map((a) => (
        <div key={a.id} className="flex items-start gap-4 rounded-xl2 border border-slate-200 p-4">
          <MapPin className="mt-1 size-5 shrink-0 text-brand-500" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="flex items-center gap-2 font-bold text-ink-950">
              {a.title} {a.is_default && <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] text-brand-600"><Star className="size-3" /> پیش‌فرض</span>}
            </p>
            <p className="mt-1 leading-6 text-slate-600">{a.province}، {a.city}، {a.address}</p>
            <p className="text-xs text-slate-400">{a.receiver} · <span className="ltr">{faDigits(a.phone)}</span> · کد پستی {faDigits(a.postal_code)}</p>
          </div>
          <button type="button" onClick={() => setEditing(a)} className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600"><Pencil className="size-4" /></button>
          <button type="button" onClick={async () => { if (confirm("این نشانی حذف شود؟")) { await fetch(`/api/account/addresses/${a.id}`, { method: "DELETE" }); load(); } }}
            className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setEditing("new")}
        className="flex w-full items-center justify-center gap-2 rounded-xl2 border-2 border-dashed border-slate-200 py-5 text-sm text-slate-500 hover:border-brand-300 hover:text-brand-600">
        <Plus className="size-4" /> افزودن نشانی جدید
      </button>
    </div>
  );
}

function Security() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          await postJSON("/api/account/password", { current_password: current, new_password: next }, "PUT");
          setMessage({ ok: true, text: "رمز عبور تغییر کرد. از سایر دستگاه‌ها خارج شدید." });
          setCurrent("");
          setNext("");
        } catch (err) {
          setMessage({ ok: false, text: (err as Error).message });
        }
        setBusy(false);
      }}
    >
      <label><span className="field-label">رمز فعلی</span><PasswordInput value={current} onChange={setCurrent} /></label>
      <label><span className="field-label">رمز جدید</span><PasswordInput value={next} onChange={setNext} autoComplete="new-password" /><PasswordHint /></label>
      {message && <p className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{message.text}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-fit">{busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} تغییر رمز</button>
    </form>
  );
}

function VerifyBanner() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl2 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
      <MailWarning className="size-5 shrink-0" />
      <span className="flex-1">ایمیل شما هنوز تأیید نشده است. لینک تأیید را در صندوق ایمیل (یا پوشه‌ی Spam) پیدا کنید.</span>
      {state === "sent" ? (
        <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="size-4" /> دوباره ارسال شد</span>
      ) : (
        <button type="button" disabled={state === "sending"} className="btn-secondary px-3 py-2 text-xs"
          onClick={async () => {
            setState("sending");
            try {
              await postJSON("/api/auth/resend-verification", {});
              setState("sent");
            } catch (err) {
              setError((err as Error).message);
              setState("idle");
            }
          }}>
          {state === "sending" && <Loader2 className="size-3.5 animate-spin" />} ارسال دوباره
        </button>
      )}
      {error && <span className="w-full text-xs text-rose-600">{error}</span>}
    </div>
  );
}

export function AccountDashboard() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading, logout } = useAuth();
  const tab = (params.get("tab") ?? "orders") as (typeof TABS)[number]["key"];

  useEffect(() => {
    if (!loading && !user) router.replace("/account/login?next=/account");
  }, [loading, user, router]);

  if (loading || !user) return <div className="grid h-80 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="card p-5 lg:sticky lg:top-40">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <span className="bg-brand-gradient grid size-12 place-items-center rounded-full text-lg font-bold text-white">
            {(user.full_name || user.username).slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-bold text-ink-950">{user.full_name || user.username}</p>
            <p className="ltr truncate text-right text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
        <nav className="mt-3 space-y-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <Link key={key} href={`/account?tab=${key}`} scroll={false}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${tab === key ? "bg-brand-50 font-medium text-brand-600" : "text-slate-600 hover:bg-slate-50"}`}>
              <Icon className="size-5" /> {label}
            </Link>
          ))}
          <Link href="/support" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50">
            <Headset className="size-5" /> پشتیبانی و تیکت‌ها
          </Link>
          <button type="button" onClick={async () => { await logout(); router.replace("/"); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-rose-50 hover:text-rose-600">
            <LogOut className="size-5" /> خروج
          </button>
        </nav>
      </aside>

      <section>
        {params.get("welcome") && (
          <div className="mb-6 rounded-xl2 bg-emerald-50 p-4 text-sm text-emerald-700">
            خوش آمدید {user.full_name || user.username}! حساب شما ساخته شد.
          </div>
        )}
        {!user.email_verified && <VerifyBanner />}
        <div className="card p-6">
          <h1 className="mb-5 text-xl font-bold text-ink-950">{TABS.find((t) => t.key === tab)?.label}</h1>
          {tab === "orders" && <Orders />}
          {tab === "profile" && <Profile user={user} />}
          {tab === "addresses" && <Addresses />}
          {tab === "security" && <Security />}
        </div>
        <p className="mt-3 text-xs text-slate-400">عضو از {faDate(user.created_at)}</p>
      </section>
    </div>
  );
}
