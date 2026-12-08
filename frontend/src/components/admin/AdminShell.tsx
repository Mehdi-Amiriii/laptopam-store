"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ExternalLink, Headset, Inbox, LayoutDashboard, Laptop, Loader2, LogOut, Menu, Receipt, Store, TicketPercent, TriangleAlert, Usb, Users, X,
} from "lucide-react";
import { adminFetch } from "@/lib/admin";

const NAV: { href: string; label: string; icon: typeof Receipt; exact?: boolean; badge?: "tickets" }[] = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "سفارش‌ها", icon: Receipt },
  { href: "/admin/laptops", label: "لپ‌تاپ‌ها", icon: Laptop },
  { href: "/admin/accessories", label: "لوازم جانبی", icon: Usb },
  { href: "/admin/tickets", label: "تیکت‌ها", icon: Headset, badge: "tickets" },
  { href: "/admin/customers", label: "مشتریان", icon: Users },
  { href: "/admin/coupons", label: "کدهای تخفیف", icon: TicketPercent },
  { href: "/admin/requests", label: "درخواست‌ها", icon: Inbox },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname.startsWith("/admin/login");
  const [state, setState] = useState<"checking" | "ok">(isLogin ? "ok" : "checking");
  const [defaultPassword, setDefaultPassword] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [waitingTickets, setWaitingTickets] = useState(0);

  useEffect(() => {
    if (isLogin) {
      setState("ok");
      return;
    }
    adminFetch<{ default_password: boolean }>("/me")
      .then((data) => {
        setDefaultPassword(data.default_password);
        setState("ok");
      })
      .catch(() => {});
  }, [isLogin]);

  useEffect(() => setMenuOpen(false), [pathname]);

  // Tickets waiting for a reply: refreshed on navigation and every minute.
  useEffect(() => {
    if (isLogin || state !== "ok") return;
    const load = () => adminFetch<{ waiting: number }>("/tickets-waiting").then((d) => setWaitingTickets(d.waiting)).catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    window.addEventListener("tickets-changed", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("tickets-changed", load);
    };
  }, [isLogin, state, pathname]);

  if (isLogin) return <div className="min-h-screen bg-slate-100">{children}</div>;
  if (state === "checking") {
    return <div className="grid min-h-screen place-items-center bg-slate-100"><Loader2 className="size-8 animate-spin text-brand-500" /></div>;
  }

  async function logout() {
    await adminFetch("/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin/login");
  }

  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-ink-950 p-4 text-slate-300">
      <Link href="/admin" className="mb-8 flex items-center gap-2.5 px-2 pt-2">
        <span className="bg-brand-gradient grid size-10 place-items-center rounded-xl text-white"><Store className="size-5" /></span>
        <span>
          <span className="block font-bold text-white">لپ‌تاپم</span>
          <span className="block text-[11px] text-slate-500">پنل مدیریت فروشگاه</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-1">
        {NAV.map(({ href, label, icon: Icon, exact, badge }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                active ? "bg-brand-gradient font-medium text-white shadow-lg shadow-brand-500/20" : "hover:bg-white/5 hover:text-white"
              }`}>
              <Icon className="size-5" /> {label}
              {badge === "tickets" && waitingTickets > 0 && (
                <span className="mr-auto grid min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold leading-5 text-white">
                  {waitingTickets.toLocaleString("fa-IR")}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-white/10 pt-3">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/5 hover:text-white">
          <ExternalLink className="size-5" /> مشاهده‌ی سایت
        </a>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/5 hover:text-rose-300">
          <LogOut className="size-5" /> خروج
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-slate-100">
      <div className="sticky top-0 hidden h-screen lg:block">{sidebar}</div>
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {sidebar}
          <button type="button" className="flex-1 bg-black/40" onClick={() => setMenuOpen(false)} aria-label="بستن"><X className="m-4 size-6 text-white" /></button>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button type="button" onClick={() => setMenuOpen(true)}><Menu className="size-6" /></button>
          <span className="font-bold">پنل مدیریت</span>
        </div>
        {defaultPassword && (
          <div className="flex items-center gap-2 bg-amber-50 px-6 py-2.5 text-sm text-amber-800">
            <TriangleAlert className="size-4" />
            رمز پیش‌فرض مدیریت فعال است؛ قبل از انتشار سایت، متغیر RETECH_ADMIN_PASSWORD را تنظیم کنید.
          </div>
        )}
        <div className="mx-auto max-w-7xl p-4 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
