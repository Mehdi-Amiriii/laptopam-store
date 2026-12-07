"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, MailCheck, Send } from "lucide-react";
import { postJSON } from "@/lib/api";
import { AuthCard } from "@/components/account/AuthCard";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  return (
    <AuthCard title="بازیابی رمز عبور" subtitle="ایمیل حساب‌تان را وارد کنید تا لینک تعیین رمز جدید برایتان ارسال شود."
      footer={<Link href="/account/login" className="font-medium text-brand-600">بازگشت به ورود</Link>}>
      {state === "sent" ? (
        <div className="text-center">
          <MailCheck className="mx-auto size-14 text-emerald-500" />
          <p className="mt-4 text-sm leading-7 text-slate-600">
            اگر حسابی با <b className="ltr">{email}</b> وجود داشته باشد، لینک بازیابی تا چند دقیقه‌ی دیگر به ایمیل‌تان می‌رسد.
            پوشه‌ی Spam را هم بررسی کنید. لینک ۱ ساعت معتبر است.
          </p>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setState("sending");
            setError("");
            try {
              await postJSON("/api/auth/forgot", { email });
              setState("sent");
            } catch (err) {
              setError((err as Error).message);
              setState("idle");
            }
          }}
        >
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field ltr" placeholder="you@gmail.com" autoFocus />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="submit" disabled={state === "sending"} className="btn-primary w-full py-3.5">
            {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} ارسال لینک بازیابی
          </button>
        </form>
      )}
    </AuthCard>
  );
}
