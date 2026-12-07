"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { postJSON } from "@/lib/api";
import { safeNext, useAuth, type User } from "@/lib/auth";
import { AuthCard, PasswordHint } from "@/components/account/AuthCard";
import { PasswordInput } from "@/components/account/PasswordInput";

function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { setUser } = useAuth();
  const [form, setForm] = useState({ full_name: "", username: "", email: "", password: "" });
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (form.password !== confirm) {
      setError("تکرار رمز عبور با رمز یکسان نیست.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await postJSON<{ user: User }>("/api/auth/register", form);
      setUser(data.user);
      router.replace(next === "/account" ? "/account?welcome=1" : next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="ساخت حساب کاربری"
      subtitle="بعد از ثبت‌نام، لینک تأیید به ایمیل‌تان فرستاده می‌شود."
      footer={<>قبلاً ثبت‌نام کرده‌اید؟ <Link href={`/account/login?next=${encodeURIComponent(next)}`} className="font-medium text-brand-600">وارد شوید</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="field-label">نام و نام خانوادگی</span>
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} autoComplete="name" className="field" />
        </label>
        <label className="block">
          <span className="field-label">نام کاربری *</span>
          <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required autoComplete="username"
            className="field ltr" placeholder="ali_rezaei" />
          <p className="mt-1 text-[11px] text-slate-400">حروف انگلیسی، عدد، _ و . — با حرف شروع شود</p>
        </label>
        <label className="block">
          <span className="field-label">ایمیل *</span>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email"
            className="field ltr" placeholder="you@gmail.com" />
        </label>
        <label className="block">
          <span className="field-label">رمز عبور *</span>
          <PasswordInput value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="new-password" />
          <PasswordHint />
        </label>
        <label className="block">
          <span className="field-label">تکرار رمز عبور *</span>
          <PasswordInput value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </label>
        {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />} ثبت‌نام
        </button>
        <p className="text-center text-[11px] leading-5 text-slate-400">
          با ثبت‌نام، <Link href="/policies#terms" className="underline">قوانین</Link> و <Link href="/policies#privacy" className="underline">حریم خصوصی</Link> را می‌پذیرید.
        </p>
      </form>
    </AuthCard>
  );
}

export default function RegisterPage() {
  return <Suspense><RegisterForm /></Suspense>;
}
