"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { postJSON } from "@/lib/api";
import { safeNext, useAuth, type User } from "@/lib/auth";
import { AuthCard } from "@/components/account/AuthCard";
import { PasswordInput } from "@/components/account/PasswordInput";

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { user, setUser } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await postJSON<{ user: User }>("/api/auth/login", { identifier, password });
      setUser(data.user);
      router.replace(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="ورود به حساب کاربری"
      subtitle="برای پیگیری سفارش‌ها و خرید سریع‌تر وارد شوید."
      footer={<>حساب ندارید؟ <Link href={`/account/register?next=${encodeURIComponent(next)}`} className="font-medium text-brand-600">ثبت‌نام کنید</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="field-label">نام کاربری یا ایمیل</span>
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoComplete="username" className="field ltr" autoFocus />
        </label>
        <label className="block">
          <span className="field-label flex justify-between">
            رمز عبور
            <Link href="/account/forgot" className="text-xs font-normal text-brand-600">فراموش کرده‌اید؟</Link>
          </span>
          <PasswordInput value={password} onChange={setPassword} />
        </label>
        {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />} ورود
        </button>
      </form>
    </AuthCard>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
