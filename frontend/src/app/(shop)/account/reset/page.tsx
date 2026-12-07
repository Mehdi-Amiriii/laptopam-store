"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { postJSON } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AuthCard, PasswordHint } from "@/components/account/AuthCard";
import { PasswordInput } from "@/components/account/PasswordInput";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const { refresh } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!token) {
    return (
      <AuthCard title="لینک نامعتبر" subtitle="این لینک کامل نیست. دوباره درخواست بازیابی بدهید.">
        <Link href="/account/forgot" className="btn-primary w-full">درخواست لینک جدید</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="تعیین رمز عبور جدید">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (password !== confirm) {
            setError("تکرار رمز عبور با رمز یکسان نیست.");
            return;
          }
          setBusy(true);
          setError("");
          try {
            await postJSON("/api/auth/reset", { token, password });
            await refresh();
            router.replace("/account?reset=1");
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <label className="block"><span className="field-label">رمز جدید</span>
          <PasswordInput value={password} onChange={setPassword} autoComplete="new-password" /><PasswordHint /></label>
        <label className="block"><span className="field-label">تکرار رمز جدید</span>
          <PasswordInput value={confirm} onChange={setConfirm} autoComplete="new-password" /></label>
        {error && (
          <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error} {error.includes("لینک") && <Link href="/account/forgot" className="font-bold underline">لینک جدید</Link>}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} ذخیره‌ی رمز جدید
        </button>
      </form>
    </AuthCard>
  );
}

export default function ResetPage() {
  return <Suspense><ResetForm /></Suspense>;
}
