"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Search, UserX } from "lucide-react";
import { adminFetch, faDateTime } from "@/lib/admin";
import { faDigits, faNumber, toman } from "@/lib/format";
import { Loading, PageTitle } from "@/components/admin/ui";

interface Customer {
  id: number; username: string; email: string; full_name: string; phone: string; email_verified: number;
  active: number; created_at: string; last_login_at: string | null; orders: number; spent: number;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [q, setQ] = useState("");

  const load = (query: string) =>
    adminFetch<Customer[]>(`/customers${query ? `?q=${encodeURIComponent(query)}` : ""}`).then(setCustomers).catch(() => {});

  useEffect(() => {
    const handle = setTimeout(() => load(q.trim()), 200);
    return () => clearTimeout(handle);
  }, [q]);

  async function toggle(customer: Customer) {
    if (customer.active && !confirm(`حساب «${customer.username}» غیرفعال شود؟ کاربر از همه‌ی دستگاه‌ها خارج می‌شود.`)) return;
    await adminFetch(`/customers/${customer.id}`, { method: "PUT", json: { active: !customer.active } });
    load(q.trim());
  }

  return (
    <>
      <PageTitle title="مشتریان" subtitle="حساب‌های کاربری ثبت‌شده در فروشگاه" />
      <label className="relative mb-4 block w-72">
        <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام، نام کاربری، ایمیل یا موبایل" className="field py-2 pr-9" />
      </label>
      {!customers ? <Loading /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-right text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">مشتری</th>
                <th className="px-4 py-3 font-medium">ایمیل</th>
                <th className="px-4 py-3 font-medium">سفارش‌ها</th>
                <th className="px-4 py-3 font-medium">مجموع خرید</th>
                <th className="px-4 py-3 font-medium">آخرین ورود</th>
                <th className="w-28 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className={c.active ? "" : "opacity-50"}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink-950">{c.full_name || "—"}</p>
                    <p className="ltr text-right text-xs text-slate-500">@{c.username}{c.phone && ` · ${faDigits(c.phone)}`}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="ltr inline-flex items-center gap-1 text-slate-600">
                      {c.email} {c.email_verified ? <BadgeCheck className="size-4 text-emerald-500" /> : null}
                    </span>
                  </td>
                  <td className="px-4 py-3">{faNumber(c.orders)}</td>
                  <td className="px-4 py-3 font-medium">{toman(c.spent)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{faDateTime(c.last_login_at)}</td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => toggle(c)}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs ${c.active ? "text-slate-500 hover:bg-rose-50 hover:text-rose-600" : "text-emerald-600 hover:bg-emerald-50"}`}>
                      <UserX className="size-4" /> {c.active ? "غیرفعال" : "فعال‌سازی"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {customers.length === 0 && <p className="p-8 text-center text-sm text-slate-500">هنوز مشتری‌ای ثبت‌نام نکرده است.</p>}
        </div>
      )}
    </>
  );
}
