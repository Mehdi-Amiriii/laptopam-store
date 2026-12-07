"use client";

import Link from "next/link";
import { faDateTime } from "@/lib/admin";
import { toman } from "@/lib/format";
import { StatusPill } from "./ui";

export interface OrderRow {
  code: string;
  status: string;
  status_label: string;
  customer_name: string;
  city: string;
  total: number;
  created_at: string;
}

export function OrdersTable({ orders }: { orders: OrderRow[] }) {
  if (orders.length === 0) return <p className="p-8 text-center text-sm text-slate-500">سفارشی یافت نشد.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50 text-right text-xs text-slate-500">
          <tr>
            <th className="px-5 py-3 font-medium">کد سفارش</th>
            <th className="px-5 py-3 font-medium">مشتری</th>
            <th className="px-5 py-3 font-medium">تاریخ</th>
            <th className="px-5 py-3 font-medium">مبلغ</th>
            <th className="px-5 py-3 font-medium">وضعیت</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((order) => (
            <tr key={order.code} className="transition hover:bg-slate-50">
              <td className="px-5 py-3.5">
                <Link href={`/admin/orders/${order.code}`} className="ltr font-mono font-medium text-brand-600 hover:underline">{order.code}</Link>
              </td>
              <td className="px-5 py-3.5">{order.customer_name}<span className="text-xs text-slate-400"> · {order.city || "حضوری"}</span></td>
              <td className="px-5 py-3.5 text-slate-500">{faDateTime(order.created_at)}</td>
              <td className="px-5 py-3.5 font-medium">{toman(order.total)}</td>
              <td className="px-5 py-3.5"><StatusPill status={order.status} label={order.status_label} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
