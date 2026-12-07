"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { postJSON } from "@/lib/api";

const SUBJECTS = ["مشاوره‌ی خرید", "درخواست دستگاه خاص", "پیگیری سفارش", "گارانتی و خدمات", "سایر"];

export function ContactForm() {
  const [form, setForm] = useState({ name: "", phone: "", subject: SUBJECTS[0], message: "" });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  if (state === "done") {
    return (
      <div className="card flex flex-col items-center justify-center gap-3 p-12 text-center">
        <CheckCircle2 className="size-14 text-emerald-500" />
        <p className="text-lg font-bold text-ink-950">پیام شما ثبت شد</p>
        <p className="text-sm text-slate-500">همکاران ما به‌زودی با شما تماس می‌گیرند.</p>
      </div>
    );
  }

  return (
    <form
      className="card space-y-4 p-6 sm:p-8"
      onSubmit={async (event) => {
        event.preventDefault();
        setState("sending");
        setError("");
        try {
          await postJSON("/api/contact", form);
          setState("done");
        } catch (err) {
          setError((err as Error).message);
          setState("idle");
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="field-label">نام</span>
          <input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" /></label>
        <label><span className="field-label">شماره موبایل</span>
          <input required inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field" /></label>
      </div>
      <label className="block"><span className="field-label">موضوع</span>
        <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="field">
          {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
        </select></label>
      <label className="block"><span className="field-label">پیام</span>
        <textarea required minLength={5} rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="field resize-none" /></label>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="btn-primary w-full py-3.5">
        {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        ارسال پیام
      </button>
    </form>
  );
}
