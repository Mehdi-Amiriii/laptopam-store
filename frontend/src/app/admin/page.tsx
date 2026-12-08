"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle, ArrowLeft, Banknote, CalendarCheck, Headset, Inbox, Laptop, PackageCheck, Receipt, Users, Wallet,
} from "lucide-react";
import { adminFetch } from "@/lib/admin";
import { faNumber, toman, tomanShort } from "@/lib/format";
import { Loading, PageTitle } from "@/components/admin/ui";
import { OrdersTable, type OrderRow } from "@/components/admin/OrdersTable";

interface Dashboard {
  revenue_month: number;
  paid_orders_month: number;
  orders_today: number;
  needs_action: number;
  laptops_available: number;
  laptops_reserved: number;
  laptops_sold: number;
  stock_value: number;
  active_reservations: number;
  open_requests: number;
  open_tickets: number;
  customers: number;
  low_stock: { id: number; name: string; stock: number }[];
  sales_series: { date: string; amount: number }[];
  recent_orders: OrderRow[];
}

function SalesChart({ series }: { series: Dashboard["sales_series"] }) {
  const max = Math.max(1, ...series.map((p) => p.amount));
  return (
    <div className="flex h-48 items-end gap-2">
      {series.map((point) => {
        const date = new Date(point.date);
        return (
          <div key={point.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-[10px] text-slate-400 opacity-0 transition group-hover:opacity-100">{tomanShort(point.amount)}</span>
            <div className="bg-brand-gradient w-full rounded-t-lg transition-all group-hover:brightness-110"
              style={{ height: `${Math.max(3, (point.amount / max) * 100)}%`, opacity: point.amount ? 1 : 0.25 }} />
            <span className="text-[10px] text-slate-400">{date.toLocaleDateString("fa-IR", { day: "numeric" })}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => {
    adminFetch<Dashboard>("/dashboard").then(setData).catch(() => {});
  }, []);
  if (!data) return <Loading />;

  const cards = [
    { label: "فروش این ماه", value: toman(data.revenue_month), hint: `${faNumber(data.paid_orders_month)} سفارش پرداخت‌شده`, icon: Banknote, color: "text-emerald-600 bg-emerald-50" },
    { label: "سفارش‌های امروز", value: faNumber(data.orders_today), hint: "ثبت‌شده از ساعت ۰۰:۰۰", icon: Receipt, color: "text-brand-600 bg-brand-50" },
    { label: "نیازمند اقدام", value: faNumber(data.needs_action), hint: "آماده‌سازی / تأیید واریز", icon: AlertTriangle, color: "text-amber-600 bg-amber-50", href: "/admin/orders?status=processing" },
    { label: "لپ‌تاپ‌های موجود", value: faNumber(data.laptops_available), hint: `ارزش: ${tomanShort(data.stock_value)} تومان`, icon: Laptop, color: "text-sky-600 bg-sky-50", href: "/admin/laptops" },
  ];

  return (
    <>
      <PageTitle title="داشبورد" subtitle="نمای کلی فروشگاه" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, hint, icon: Icon, color, href }) => {
          const body = (
            <div className="card flex items-center gap-4 p-5 transition hover:shadow-md">
              <span className={`grid size-12 place-items-center rounded-2xl ${color}`}><Icon className="size-6" /></span>
              <div className="min-w-0">
                <div className="text-xs text-slate-500">{label}</div>
                <div className="truncate text-xl font-bold text-ink-950">{value}</div>
                <div className="text-[11px] text-slate-400">{hint}</div>
              </div>
            </div>
          );
          return href ? <Link key={label} href={href}>{body}</Link> : <div key={label}>{body}</div>;
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="card p-6">
          <h2 className="mb-4 font-bold text-ink-950">فروش ۱۴ روز اخیر</h2>
          <SalesChart series={data.sales_series} />
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Link href="/admin/customers" className="card p-5 transition hover:shadow-md">
              <Users className="size-6 text-emerald-500" />
              <div className="mt-2 text-xl font-bold">{faNumber(data.customers)}</div>
              <div className="text-xs text-slate-500">مشتری ثبت‌نام‌شده</div>
            </Link>
            <Link href="/admin/tickets?status=waiting"
              className={`card p-5 transition hover:shadow-md ${data.open_tickets > 0 ? "ring-2 ring-rose-200" : ""}`}>
              <Headset className={`size-6 ${data.open_tickets > 0 ? "text-rose-500" : "text-brand-500"}`} />
              <div className="mt-2 text-xl font-bold">{faNumber(data.open_tickets)}</div>
              <div className="text-xs text-slate-500">تیکت منتظر پاسخ</div>
            </Link>
            <Link href="/admin/requests" className="card p-5 transition hover:shadow-md">
              <CalendarCheck className="size-6 text-violet-500" />
              <div className="mt-2 text-xl font-bold">{faNumber(data.active_reservations)}</div>
              <div className="text-xs text-slate-500">رزرو فعال</div>
            </Link>
            <Link href="/admin/requests" className="card p-5 transition hover:shadow-md">
              <Inbox className="size-6 text-sky-500" />
              <div className="mt-2 text-xl font-bold">{faNumber(data.open_requests)}</div>
              <div className="text-xs text-slate-500">پیام / معاوضه‌ی جدید</div>
            </Link>
          </div>
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold text-ink-950"><PackageCheck className="size-5 text-amber-500" /> موجودی رو به اتمام</h2>
            {data.low_stock.length === 0 ? (
              <p className="text-sm text-slate-500">همه‌ی لوازم جانبی موجودی کافی دارند.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {data.low_stock.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span className="truncate text-slate-700">{item.name}</span>
                    <span className={item.stock === 0 ? "font-bold text-rose-600" : "font-bold text-amber-600"}>{faNumber(item.stock)} عدد</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card flex items-center gap-3 p-5 text-sm">
            <Wallet className="size-5 text-slate-400" />
            <span className="text-slate-600">{faNumber(data.laptops_sold)} لپ‌تاپ فروخته شده · {faNumber(data.laptops_reserved)} رزرو</span>
          </div>
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between p-5">
          <h2 className="font-bold text-ink-950">آخرین سفارش‌ها</h2>
          <Link href="/admin/orders" className="flex items-center gap-1 text-sm text-brand-600">همه <ArrowLeft className="size-4" /></Link>
        </div>
        <OrdersTable orders={data.recent_orders} />
      </div>
    </>
  );
}
