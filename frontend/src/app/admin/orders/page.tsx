"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { adminFetch } from "@/lib/admin";
import { faNumber } from "@/lib/format";
import { Loading, PageTitle } from "@/components/admin/ui";
import { OrdersTable, type OrderRow } from "@/components/admin/OrdersTable";

const TABS: [string, string][] = [
  ["", "همه"],
  ["processing", "در حال آماده‌سازی"],
  ["pending_review", "تأیید واریز"],
  ["pending_payment", "در انتظار پرداخت"],
  ["shipped", "ارسال‌شده"],
  ["delivered", "تحویل‌شده"],
  ["cancelled", "لغوشده"],
];

function Orders() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") ?? "";
  const [q, setQ] = useState("");
  const [data, setData] = useState<{ orders: OrderRow[]; counts: Record<string, number> } | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      const query = new URLSearchParams();
      if (status) query.set("status", status);
      if (q.trim()) query.set("q", q.trim());
      adminFetch<{ orders: OrderRow[]; counts: Record<string, number> }>(`/orders?${query}`).then(setData).catch(() => {});
    }, 200);
    return () => clearTimeout(handle);
  }, [status, q]);

  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      <PageTitle title="سفارش‌ها" subtitle="مدیریت و پیگیری وضعیت سفارش‌ها" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => router.replace(key ? `/admin/orders?status=${key}` : "/admin/orders")}
            className={`rounded-full px-3.5 py-1.5 text-sm transition ${status === key ? "bg-ink-950 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-200"}`}>
            {label} <span className="opacity-60">{faNumber(key ? data?.counts[key] ?? 0 : total)}</span>
          </button>
        ))}
        <label className="relative mr-auto">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="کد، نام یا موبایل" className="field w-64 py-2 pr-9" />
        </label>
      </div>
      <div className="card overflow-hidden">{data ? <OrdersTable orders={data.orders} /> : <Loading />}</div>
    </>
  );
}

export default function OrdersPage() {
  return <Suspense fallback={<Loading />}><Orders /></Suspense>;
}
