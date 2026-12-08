"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  BadgePercent, ChevronDown, Headset, Laptop, LogOut, MapPin, Menu, Package, PackageSearch, Repeat, Scale, Search,
  ShieldCheck, ShoppingBag, Sparkles, Store, Truck, UserRound, Usb, X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { faNumber } from "@/lib/format";
import { BRAND } from "@/lib/brand";

const NAV = [
  { href: "/laptops", label: "لپ‌تاپ استوک", icon: Laptop },
  { href: "/accessories", label: "لوازم جانبی و ارتقا", icon: Usb },
  { href: "/finder", label: "لپ‌تاپ‌یاب", icon: Sparkles },
  { href: "/compare", label: "مقایسه", icon: Scale },
  { href: "/trade-in", label: "فروش لپ‌تاپ شما", icon: Repeat },
];

// usePathname() is request-time data, so active-link highlighting lives in its
// own component behind <Suspense>; the fallback renders the same links plainly.
function NavLinks({ pathname }: { pathname: string }) {
  return (
    <>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`relative flex items-center gap-1.5 py-3 text-sm transition-colors ${
              active ? "font-medium text-brand-600" : "text-slate-600 hover:text-ink-950"
            }`}
          >
            <Icon className="size-4" />
            {label}
            {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand-500" />}
          </Link>
        );
      })}
    </>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function SearchBox({ className = "", onDone }: { className?: string; onDone?: () => void }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <form
      className={`relative ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        if (!q) return;
        router.push(`/search?q=${encodeURIComponent(q)}`);
        onDone?.();
      }}
    >
      <Search className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="جستجو در لپ‌تاپ‌ها و لوازم جانبی…"
        className="h-11 w-full rounded-xl bg-slate-100 pl-4 pr-11 text-sm outline-none ring-brand-500/20 transition focus:bg-white focus:ring-4"
      />
    </form>
  );
}

function CartButton() {
  const { cartCount, setDrawerOpen, ready } = useStore();
  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      className="relative grid size-11 place-items-center rounded-xl border border-slate-200 text-slate-700 transition hover:border-brand-200 hover:text-brand-600"
      aria-label="سبد خرید"
    >
      <ShoppingBag className="size-5" />
      {ready && cartCount > 0 && (
        <span className="bg-brand-gradient absolute -left-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold leading-5 text-white ring-2 ring-white">
          {faNumber(cartCount)}
        </span>
      )}
    </button>
  );
}

/** Unread support replies for the logged-in customer (polled every 2 minutes). */
function useTicketUnread() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    let alive = true;
    const load = () =>
      fetch("/api/tickets/unread", { credentials: "same-origin", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { unread: 0 }))
        .then((d) => alive && setUnread(d.unread ?? 0))
        .catch(() => {});
    load();
    const timer = setInterval(load, 120_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [user, pathname]);
  return unread;
}

function SupportLink() {
  const unread = useTicketUnread();
  return (
    <Link
      href="/support"
      className="relative hidden items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-ink-950 lg:flex"
    >
      <Headset className="size-5" />
      پشتیبانی
      {unread > 0 && (
        <span className="absolute -left-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white">
          {faNumber(unread)}
        </span>
      )}
    </Link>
  );
}

function AccountButton() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  if (loading) return <span className="size-11 rounded-xl border border-slate-200" />;
  if (!user) {
    return (
      <Link href="/account/login" className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-700 transition hover:border-brand-200 hover:text-brand-600">
        <UserRound className="size-5" /> <span className="hidden sm:inline">ورود | ثبت‌نام</span>
      </Link>
    );
  }
  const name = user.full_name || user.username;
  return (
    <div className="relative" onMouseLeave={() => setOpen(false)}>
      <button type="button" onClick={() => setOpen((v) => !v)}
        className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-2.5 text-sm text-slate-700 transition hover:border-brand-200">
        <span className="bg-brand-gradient grid size-7 place-items-center rounded-full text-xs font-bold text-white">{name.slice(0, 1).toUpperCase()}</span>
        <span className="hidden max-w-28 truncate sm:inline">{name}</span>
        <ChevronDown className="size-4 text-slate-400" />
      </button>
      {open && (
        <div className="animate-fade-up absolute left-0 top-full z-50 w-52 pt-2">
          <div className="card overflow-hidden p-1.5 shadow-xl">
            {[
              ["/account?tab=orders", "سفارش‌های من", Package],
              ["/account?tab=profile", "اطلاعات حساب", UserRound],
              ["/account?tab=addresses", "نشانی‌ها", MapPin],
              ["/support", "تیکت‌های پشتیبانی", Headset],
            ].map(([href, label, Icon]) => {
              const I = Icon as typeof Package;
              return (
                <Link key={href as string} href={href as string} onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                  <I className="size-4 text-slate-400" /> {label as string}
                </Link>
              );
            })}
            <button type="button" onClick={() => { setOpen(false); logout(); }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-rose-50 hover:text-rose-600">
              <LogOut className="size-4 text-slate-400" /> خروج
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl">
      {/* Announcement bar */}
      <div className="bg-ink-950 text-[12px] text-slate-300">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-center gap-6 px-4 sm:justify-between sm:px-6">
          <span className="flex items-center gap-1.5"><Truck className="size-3.5 text-brand-400" /> ارسال رایگان برای خرید بالای ۴۰ میلیون تومان</span>
          <span className="hidden items-center gap-1.5 sm:flex"><ShieldCheck className="size-3.5 text-brand-400" /> گارانتی فروشگاه روی همه‌ی لپ‌تاپ‌ها</span>
          <span className="hidden items-center gap-1.5 md:flex"><BadgePercent className="size-3.5 text-brand-400" /> اولین خرید با کد WELCOME5 تخفیف بگیرید</span>
        </div>
      </div>

      <div className="border-b border-slate-200/70">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-8">
          <button type="button" className="rounded-lg p-2 text-slate-700 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="منو">
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>

          <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
            <span className="bg-brand-gradient grid size-10 place-items-center rounded-xl text-white shadow-lg shadow-brand-500/30">
              <Store className="size-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold text-ink-950">{BRAND.name}</span>
              <span className="hidden text-[11px] text-slate-500 sm:block">{BRAND.fullName}</span>
            </span>
          </Link>

          <SearchBox className="hidden max-w-xl flex-1 md:block" />

          <div className="mr-auto flex items-center gap-2">
            <Link
              href="/track"
              className="hidden items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-ink-950 xl:flex"
            >
              <PackageSearch className="size-5" />
              پیگیری سفارش
            </Link>
            <Suspense fallback={null}>
              <SupportLink />
            </Suspense>
            <AccountButton />
            <CartButton />
          </div>
        </div>

        <nav className="mx-auto hidden max-w-7xl items-center gap-7 px-6 lg:flex">
          <Suspense fallback={<NavLinks pathname="" />}>
            <ActiveNavLinks />
          </Suspense>
        </nav>
      </div>

      {open && (
        <div className="animate-fade-up border-b border-slate-200 bg-white px-4 pb-4 pt-3 lg:hidden">
          <SearchBox className="mb-3 md:hidden" onDone={() => setOpen(false)} />
          {[...NAV, { href: "/track", label: "پیگیری سفارش", icon: PackageSearch }, { href: "/support", label: "پشتیبانی و تیکت", icon: Headset }].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-3 text-slate-700 hover:bg-slate-50">
              <Icon className="size-5 text-brand-500" />
              {label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
