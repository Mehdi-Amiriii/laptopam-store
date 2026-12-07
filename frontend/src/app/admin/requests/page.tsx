"use client";

import { useEffect, useState } from "react";
import { Check, Phone } from "lucide-react";
import { adminFetch, faDateTime } from "@/lib/admin";
import { faDigits, faNumber, toman } from "@/lib/format";
import { Loading, PageTitle } from "@/components/admin/ui";

interface Requests {
  reservations: { id: number; name: string; phone: string; status: string; created_at: string; expires_at: string; laptop: string; serial: string; price: number }[];
  tradeins: { id: number; contact: string; estimate: number; handled: number; created_at: string; details: Record<string, string | number | boolean> }[];
  messages: { id: number; name: string; phone: string; subject: string; message: string; handled: number; created_at: string }[];
}

const RES_STATUS: Record<string, [string, string]> = {
  active: ["فعال", "bg-violet-50 text-violet-700"],
  completed: ["فروخته شد", "bg-emerald-50 text-emerald-700"],
  cancelled: ["لغو / منقضی", "bg-slate-100 text-slate-500"],
};

function PhoneLink({ phone }: { phone: string }) {
  return <a href={`tel:${phone}`} className="ltr inline-flex items-center gap-1 text-brand-600"><Phone className="size-3.5" />{faDigits(phone)}</a>;
}

export default function RequestsPage() {
  const [data, setData] = useState<Requests | null>(null);
  const [tab, setTab] = useState<"reservations" | "tradeins" | "messages">("reservations");
  const load = () => adminFetch<Requests>("/requests").then(setData).catch(() => {});
  useEffect(() => { load(); }, []);

  if (!data) return <Loading />;

  const tabs = [
    ["reservations", "رزروهای حضوری", data.reservations.filter((r) => r.status === "active").length],
    ["tradeins", "درخواست معاوضه", data.tradeins.filter((t) => !t.handled).length],
    ["messages", "پیام‌های تماس", data.messages.filter((m) => !m.handled).length],
  ] as const;

  return (
    <>
      <PageTitle title="درخواست‌های مشتریان" subtitle="رزرو تست حضوری، معاوضه و پیام‌های فرم تماس" />
      <div className="mb-4 flex gap-2">
        {tabs.map(([key, label, count]) => (
          <button key={key} type="button" onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-sm ${tab === key ? "bg-ink-950 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {label} {count > 0 && <span className="mr-1 rounded-full bg-rose-500 px-1.5 text-[11px] text-white">{faNumber(count)}</span>}
          </button>
        ))}
      </div>

      {tab === "reservations" && (
        <div className="card divide-y divide-slate-100">
          {data.reservations.length === 0 && <p className="p-8 text-center text-sm text-slate-500">رزروی ثبت نشده است.</p>}
          {data.reservations.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-4 p-4 text-sm">
              <div className="min-w-48 flex-1">
                <p className="font-medium">{r.name} · <PhoneLink phone={r.phone} /></p>
                <p className="ltr text-right text-xs text-slate-500">{r.laptop} — {r.serial} — {toman(r.price)}</p>
              </div>
              <p className="text-xs text-slate-500">ثبت: {faDateTime(r.created_at)}<br />مهلت: {faDateTime(r.expires_at)}</p>
              <span className={`rounded-full px-2.5 py-1 text-xs ${RES_STATUS[r.status][1]}`}>{RES_STATUS[r.status][0]}</span>
              {r.status === "active" && (
                <div className="flex gap-2">
                  <button type="button" className="btn-primary px-3 py-2 text-xs" onClick={async () => { await adminFetch(`/reservations/${r.id}`, { method: "PUT", json: { status: "completed" } }); load(); }}>فروخته شد</button>
                  <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={async () => { await adminFetch(`/reservations/${r.id}`, { method: "PUT", json: { status: "cancelled" } }); load(); }}>لغو</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "tradeins" && (
        <div className="card divide-y divide-slate-100">
          {data.tradeins.length === 0 && <p className="p-8 text-center text-sm text-slate-500">درخواستی ثبت نشده است.</p>}
          {data.tradeins.map((t) => (
            <div key={t.id} className={`flex flex-wrap items-center gap-4 p-4 text-sm ${t.handled ? "opacity-50" : ""}`}>
              <div className="flex-1">
                <p className="font-medium"><PhoneLink phone={t.contact} /> · تخمین {toman(t.estimate)}</p>
                <p className="text-xs text-slate-500">
                  {String(t.details.brand)} · i{String(t.details.cpu_tier)} · {faNumber(Number(t.details.ram_gb))} گیگ رم · {faNumber(Number(t.details.age_years))} سال · وضعیت {String(t.details.condition)}{t.details.works ? "" : " · معیوب"}
                </p>
              </div>
              <span className="text-xs text-slate-400">{faDateTime(t.created_at)}</span>
              {!t.handled && (
                <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={async () => { await adminFetch(`/requests/tradein/${t.id}/handled`, { method: "PUT" }); load(); }}>
                  <Check className="size-4" /> پیگیری شد
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "messages" && (
        <div className="space-y-3">
          {data.messages.length === 0 && <p className="card p-8 text-center text-sm text-slate-500">پیامی ثبت نشده است.</p>}
          {data.messages.map((m) => (
            <div key={m.id} className={`card p-5 text-sm ${m.handled ? "opacity-50" : ""}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold">{m.name}</span><PhoneLink phone={m.phone} />
                {m.subject && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs text-brand-600">{m.subject}</span>}
                <span className="mr-auto text-xs text-slate-400">{faDateTime(m.created_at)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line leading-7 text-slate-700">{m.message}</p>
              {!m.handled && (
                <button type="button" className="btn-secondary mt-3 px-3 py-2 text-xs" onClick={async () => { await adminFetch(`/requests/message/${m.id}/handled`, { method: "PUT" }); load(); }}>
                  <Check className="size-4" /> پاسخ داده شد
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
