"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, Headset, Inbox, Loader2, LogIn, MessageSquarePlus, Phone } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { BRAND, telLink, whatsappLink } from "@/lib/brand";
import { faDigits, faNumber } from "@/lib/format";
import { CUSTOMER_STATUS_LABEL, TICKET_STATUS_STYLES, timeAgo, type TicketSummary } from "@/lib/tickets";
import { InstagramIcon, TelegramIcon, WhatsAppIcon } from "../SocialIcons";
import { TicketStatusPill } from "./TicketThread";

function Channels() {
  const items = [
    { href: whatsappLink("سلام، از سایت لپ‌تاپم پیام می‌دهم."), label: "واتساپ", Icon: WhatsAppIcon, tone: "bg-emerald-500" },
    { href: BRAND.telegram, label: "تلگرام", Icon: TelegramIcon, tone: "bg-sky-500" },
    { href: BRAND.instagram, label: "اینستاگرام", Icon: InstagramIcon, tone: "bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600" },
    { href: telLink, label: faDigits(BRAND.phone), Icon: Phone, tone: "bg-ink-900" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(({ href, label, Icon, tone }) => (
        <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer"
          className="card flex items-center gap-3 p-3.5 text-sm font-medium text-ink-950 transition hover:-translate-y-0.5 hover:shadow-md">
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-white ${tone}`}><Icon className="size-4" /></span>
          <span className={/[0-9۰-۹]{6}/.test(label) ? "ltr" : ""}>{label}</span>
        </a>
      ))}
    </div>
  );
}

export function SupportHome() {
  const { user, loading } = useAuth();
  const [tickets, setTickets] = useState<TicketSummary[] | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/tickets", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { tickets: [] }))
      .then((data) => setTickets(data.tickets));
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-ink-950 px-6 py-10 text-white sm:px-10">
        <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <span className="bg-brand-gradient grid size-16 place-items-center rounded-2xl shadow-lg shadow-brand-500/30">
            <Headset className="size-8" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold sm:text-3xl">پشتیبانی لپ‌تاپم</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">
              پیگیری سفارش، گارانتی، مشکل فنی یا مشاوره‌ی خرید؟ تیکت ثبت کنید تا کارشناس ما پاسخ دهد؛ پاسخ را همین‌جا
              می‌بینید و با ایمیل هم خبرتان می‌کنیم.
            </p>
          </div>
          {user && (
            <Link href="/support/new" className="btn-primary">
              <MessageSquarePlus className="size-5" /> تیکت جدید
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <Loader2 className="mx-auto my-10 size-8 animate-spin text-brand-500" />
      ) : !user ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <LogIn className="size-10 text-brand-400" />
          <p className="font-bold text-ink-950">برای ثبت و پیگیری تیکت وارد حساب کاربری شوید</p>
          <p className="text-sm text-slate-500">حساب ندارید؟ ثبت‌نام کمتر از یک دقیقه طول می‌کشد.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link href="/account/login?next=/support" className="btn-primary">ورود</Link>
            <Link href="/account/register?next=/support" className="btn-secondary">ثبت‌نام</Link>
          </div>
        </div>
      ) : (
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-ink-950">
            <Inbox className="size-5 text-brand-500" /> تیکت‌های من
          </h2>
          {!tickets ? (
            <Loader2 className="mx-auto my-10 size-7 animate-spin text-brand-500" />
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Headset className="size-12 text-brand-200" />
              <p className="font-bold text-ink-950">هنوز تیکتی ثبت نکرده‌اید</p>
              <Link href="/support/new" className="btn-primary mt-1"><MessageSquarePlus className="size-4" /> ثبت اولین تیکت</Link>
            </div>
          ) : (
            <ul className="stagger divide-y divide-slate-100">
              {tickets.map((ticket) => (
                <li key={ticket.code}>
                  <Link href={`/support/${ticket.code}`} className="group flex flex-wrap items-center gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold text-ink-950">{ticket.subject}</span>
                        {ticket.unread > 0 && (
                          <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                            {faNumber(ticket.unread)} پاسخ جدید
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        <span className="ltr font-mono">{ticket.code}</span> · {ticket.category_label}
                        {ticket.order_code && <> · سفارش <span className="ltr font-mono">{ticket.order_code}</span></>}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-left">
                      <div>
                        <TicketStatusPill className={TICKET_STATUS_STYLES[ticket.status]} label={CUSTOMER_STATUS_LABEL[ticket.status]} />
                        <div className="mt-1 text-[11px] text-slate-400">{timeAgo(ticket.updated_at)}</div>
                      </div>
                      <ChevronLeft className="size-5 text-slate-300 transition group-hover:-translate-x-1 group-hover:text-brand-500" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div>
        <h2 className="mb-3 text-sm font-bold text-slate-600">یا مستقیم در ارتباط باشید ({BRAND.hours})</h2>
        <Channels />
      </div>
    </div>
  );
}
