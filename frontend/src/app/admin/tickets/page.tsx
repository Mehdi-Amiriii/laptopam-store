"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChevronLeft, Headset, Search } from "lucide-react";
import { adminFetch } from "@/lib/admin";
import { faNumber } from "@/lib/format";
import { TICKET_STATUS_STYLES, timeAgo, type TicketStatus, type TicketSummary } from "@/lib/tickets";
import { Loading, PageTitle } from "@/components/admin/ui";
import { TicketStatusPill } from "@/components/support/TicketThread";

const TABS: [string, string][] = [
  ["waiting", "منتظر پاسخ"],
  ["", "همه"],
  ["answered", "پاسخ داده‌شده"],
  ["closed", "بسته"],
];

interface Board {
  tickets: TicketSummary[];
  counts: Record<TicketStatus, number>;
  waiting: number;
}

function Tickets() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") ?? "waiting";
  const [q, setQ] = useState("");
  const [data, setData] = useState<Board | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      const query = new URLSearchParams();
      if (status) query.set("status", status);
      if (q.trim()) query.set("q", q.trim());
      adminFetch<Board>(`/tickets?${query}`).then(setData).catch(() => {});
    }, 200);
    return () => clearTimeout(handle);
  }, [status, q]);

  const count = (key: string) => {
    if (!data) return 0;
    if (key === "waiting") return data.waiting;
    if (key === "") return Object.values(data.counts).reduce((a, b) => a + b, 0);
    return data.counts[key as TicketStatus] ?? 0;
  };

  return (
    <>
      <PageTitle title="تیکت‌های پشتیبانی" subtitle="پاسخ به سؤال‌ها و مشکلات مشتریان؛ مشتری با ایمیل از پاسخ باخبر می‌شود." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map(([key, label]) => (
          <button key={key || "all"} type="button"
            onClick={() => router.replace(`/admin/tickets?status=${key}`)}
            className={`rounded-full px-3.5 py-1.5 text-sm transition ${status === key ? "bg-ink-950 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-200"}`}>
            {label} <span className="opacity-60">{faNumber(count(key))}</span>
          </button>
        ))}
        <label className="relative mr-auto">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="کد، موضوع، کاربر یا سفارش" className="field w-64 py-2 pr-9" />
        </label>
      </div>
      <div className="card overflow-hidden">
        {!data ? (
          <Loading />
        ) : data.tickets.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-slate-500">
            <Headset className="size-10 text-slate-300" />
            {status === "waiting" ? "تیکتی منتظر پاسخ نیست. 👌" : "تیکتی پیدا نشد."}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.tickets.map((ticket) => (
              <li key={ticket.code}>
                <Link href={`/admin/tickets/${ticket.code}`} className="group flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-slate-50">
                  <span className={`size-2.5 shrink-0 rounded-full ${ticket.unread > 0 ? "bg-rose-500" : "bg-transparent"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`truncate ${ticket.unread > 0 ? "font-bold" : "font-medium"} text-ink-950`}>{ticket.subject}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">{ticket.category_label}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      <span className="ltr font-mono">{ticket.code}</span> · {ticket.full_name || ticket.username}{" "}
                      <span className="ltr inline-block">@{ticket.username}</span>
                      {ticket.order_code && <> · سفارش <span className="ltr font-mono">{ticket.order_code}</span></>}
                    </p>
                  </div>
                  <div className="text-left">
                    <TicketStatusPill className={TICKET_STATUS_STYLES[ticket.status]} label={ticket.status_label} />
                    <div className="mt-1 text-[11px] text-slate-400">{timeAgo(ticket.updated_at)}</div>
                  </div>
                  <ChevronLeft className="size-5 text-slate-300 transition group-hover:-translate-x-1 group-hover:text-brand-500" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export default function AdminTicketsPage() {
  return <Suspense fallback={<Loading />}><Tickets /></Suspense>;
}
