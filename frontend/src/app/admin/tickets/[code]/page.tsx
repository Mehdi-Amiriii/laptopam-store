"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ChevronRight, Mail, Package, Phone, UserRound } from "lucide-react";
import { adminFetch } from "@/lib/admin";
import { faDigits, faNumber } from "@/lib/format";
import { TICKET_STATUS_STYLES, faDateTime, sendForm, type TicketDetail, type TicketStatus } from "@/lib/tickets";
import { Loading, Notice, PageTitle } from "@/components/admin/ui";
import { ReplyBox, TicketStatusPill, TicketThread } from "@/components/support/TicketThread";

const QUICK_REPLIES = [
  "سلام، وقت بخیر. ممنون از پیامتان؛ موضوع را بررسی می‌کنیم و تا پایان امروز نتیجه را اطلاع می‌دهیم.",
  "سلام، سفارش شما ارسال شده و کد رهگیری در صفحه‌ی سفارش ثبت شده است.",
  "سلام، لطفاً دستگاه را برای بررسی رایگان به فروشگاه بیاورید یا از طریق پست ارسال کنید؛ هزینه‌ی ارسال در دوره‌ی گارانتی با ماست.",
];

export default function AdminTicketPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [replyKey, setReplyKey] = useState(0);
  const [prefill, setPrefill] = useState("");

  const load = useCallback(
    () => adminFetch<TicketDetail>(`/tickets/${encodeURIComponent(code)}`).then(setTicket).catch((e) => setError(e.message)),
    [code],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(status: TicketStatus) {
    await adminFetch(`/tickets/${code}`, { method: "PUT", json: { status } });
    setNotice(status === "closed" ? "تیکت بسته شد." : "تیکت دوباره باز شد.");
    window.dispatchEvent(new Event("tickets-changed"));
    load();
  }

  if (!ticket) return error ? <Notice kind="error">{error}</Notice> : <Loading />;
  const customer = ticket.customer!;

  return (
    <>
      <Link href="/admin/tickets" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600">
        <ChevronRight className="size-4" /> همه‌ی تیکت‌ها
      </Link>
      <PageTitle
        title={ticket.subject}
        subtitle={`${ticket.code} · ${ticket.category_label} · ${faDateTime(ticket.created_at)}`}
        actions={
          <>
            <TicketStatusPill className={TICKET_STATUS_STYLES[ticket.status]} label={ticket.status_label} />
            {ticket.status === "closed" ? (
              <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => setStatus("open")}>بازکردن دوباره</button>
            ) : (
              <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => setStatus("closed")}>بستن تیکت</button>
            )}
          </>
        }
      />
      {notice && <div className="mb-4"><Notice kind="success">{notice}</Notice></div>}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-5">
          <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
            <TicketThread messages={ticket.messages} viewer="admin" customerName={customer.full_name || customer.username} />
          </div>
          <div className="card p-5">
            <div className="mb-3 flex flex-wrap gap-2">
              {QUICK_REPLIES.map((text) => (
                <button key={text} type="button" title={text}
                  onClick={() => {
                    setPrefill(text);
                    setReplyKey((k) => k + 1);
                  }}
                  className="max-w-56 truncate rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600 hover:bg-brand-50 hover:text-brand-700">
                  {text}
                </button>
              ))}
            </div>
            <ReplyBox
              key={replyKey}
              initialBody={prefill}
              placeholder="پاسخ به مشتری…"
              onSend={async (form) => {
                await sendForm(`/api/admin/tickets/${ticket.code}/messages`, form);
                setNotice(form.get("close") ? "پاسخ ارسال و تیکت بسته شد." : "پاسخ ارسال شد و مشتری با ایمیل باخبر شد.");
                setPrefill("");
                window.dispatchEvent(new Event("tickets-changed"));
                await load();
              }}
              extra={
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" name="close" value="true" className="size-4 accent-brand-500" /> بستن تیکت بعد از ارسال
                </label>
              }
            />
          </div>
        </div>

        <aside className="card space-y-3 p-5 text-sm lg:sticky lg:top-8">
          <h2 className="font-bold text-ink-950">مشتری</h2>
          <p className="flex items-center gap-2 text-slate-700"><UserRound className="size-4 text-slate-400" /> {customer.full_name || "—"}
            <span className="ltr text-xs text-slate-400">@{customer.username}</span></p>
          <a href={`mailto:${customer.email}`} className="ltr flex items-center justify-end gap-2 text-slate-600 hover:text-brand-600">
            {customer.email} <Mail className="size-4 text-slate-400" />
          </a>
          {customer.phone && (
            <a href={`tel:${customer.phone}`} className="flex items-center gap-2 text-slate-600 hover:text-brand-600">
              <Phone className="size-4 text-slate-400" /> <span className="ltr">{faDigits(customer.phone)}</span>
            </a>
          )}
          {ticket.order_code && (
            <Link href={`/admin/orders/${ticket.order_code}`} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-slate-700 hover:text-brand-600">
              <Package className="size-4" /> سفارش <span className="ltr font-mono">{ticket.order_code}</span>
            </Link>
          )}
          <p className="text-xs text-slate-400">تیکت‌های دیگر این مشتری: {faNumber(customer.other_tickets)}</p>
        </aside>
      </div>
    </>
  );
}
