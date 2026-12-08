"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Loader2, Lock, Package } from "lucide-react";
import { postJSON } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CUSTOMER_STATUS_LABEL, TICKET_STATUS_STYLES, faDateTime, sendForm, type TicketDetail } from "@/lib/tickets";
import { ReplyBox, TicketStatusPill, TicketThread } from "./TicketThread";

export function TicketView({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const { user, loading } = useAuth();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/tickets/${encodeURIComponent(code)}`, { cache: "no-store" });
    if (!response.ok) {
      setError(response.status === 404 ? "این تیکت پیدا نشد یا متعلق به حساب شما نیست." : "خطا در دریافت تیکت.");
      return;
    }
    setTicket(await response.json());
  }, [code]);

  useEffect(() => {
    if (!loading && !user) router.replace(`/account/login?next=/support/${code}`);
    if (user) load();
  }, [loading, user, router, code, load]);

  // Light polling so a support reply shows up without a refresh.
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [user, load]);

  if (error) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <p className="font-bold text-ink-950">{error}</p>
        <Link href="/support" className="btn-secondary mt-5">بازگشت به تیکت‌ها</Link>
      </div>
    );
  }
  if (!ticket || !user) return <Loader2 className="mx-auto my-20 size-8 animate-spin text-brand-500" />;

  const closed = ticket.status === "closed";
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/support" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600">
        <ChevronRight className="size-4" /> تیکت‌های من
      </Link>

      {search.get("created") && (
        <div className="animate-fade-up flex items-center gap-3 rounded-xl2 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 className="size-5 shrink-0" /> تیکت شما ثبت شد. پاسخ کارشناس را همین‌جا می‌بینید و با ایمیل هم خبرتان می‌کنیم.
        </div>
      )}

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-ink-950">{ticket.subject}</h1>
            <p className="mt-1.5 text-xs text-slate-500">
              <span className="ltr font-mono">{ticket.code}</span> · {ticket.category_label} · {faDateTime(ticket.created_at)}
            </p>
          </div>
          <TicketStatusPill className={TICKET_STATUS_STYLES[ticket.status]} label={CUSTOMER_STATUS_LABEL[ticket.status]} />
        </div>
        {ticket.order_code && (
          <Link href={`/order/${ticket.order_code}`}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:text-brand-600">
            <Package className="size-4" /> سفارش <span className="ltr font-mono">{ticket.order_code}</span>
          </Link>
        )}
      </div>

      <div className="rounded-3xl bg-slate-50 p-4 sm:p-6">
        <TicketThread messages={ticket.messages} viewer="user" customerName={user.full_name || user.username} />
      </div>

      <div className="card p-6">
        {closed ? (
          <p className="mb-4 flex items-center gap-2 text-sm text-slate-500">
            <Lock className="size-4" /> این تیکت بسته شده است؛ اگر پیام جدیدی بفرستید دوباره باز می‌شود.
          </p>
        ) : null}
        <ReplyBox
          onSend={async (form) => {
            await sendForm(`/api/tickets/${ticket.code}/messages`, form);
            await load();
          }}
          extra={
            !closed && (
              <button type="button" className="text-xs text-slate-500 underline-offset-4 hover:text-rose-600 hover:underline"
                onClick={async () => {
                  if (!confirm("مشکل حل شد و تیکت بسته شود؟")) return;
                  await postJSON(`/api/tickets/${ticket.code}/close`, {});
                  await load();
                }}>
                مشکل حل شد، تیکت را ببند
              </button>
            )
          }
        />
      </div>
    </div>
  );
}
