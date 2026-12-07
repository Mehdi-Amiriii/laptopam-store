"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { postJSON } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AuthCard } from "@/components/account/AuthCard";

function Verify() {
  const token = useSearchParams().get("token") ?? "";
  const { refresh } = useAuth();
  const [state, setState] = useState<"working" | "ok" | "error">("working");
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    postJSON("/api/auth/verify", { token })
      .then(() => {
        setState("ok");
        refresh();
      })
      .catch((err: Error) => {
        setError(err.message);
        setState("error");
      });
  }, [token, refresh]);

  return (
    <AuthCard title={state === "ok" ? "ایمیل شما تأیید شد" : state === "error" ? "تأیید انجام نشد" : "در حال تأیید…"}>
      <div className="text-center">
        {state === "working" && <Loader2 className="mx-auto size-12 animate-spin text-brand-500" />}
        {state === "ok" && <CheckCircle2 className="mx-auto size-14 text-emerald-500" />}
        {state === "error" && (
          <>
            <XCircle className="mx-auto size-14 text-rose-500" />
            <p className="mt-3 text-sm text-slate-600">{error} از صفحه‌ی حساب کاربری می‌توانید ایمیل تأیید را دوباره بفرستید.</p>
          </>
        )}
        {state !== "working" && <Link href="/account" className="btn-primary mt-6 w-full">رفتن به حساب کاربری</Link>}
      </div>
    </AuthCard>
  );
}

export default function VerifyPage() {
  return <Suspense><Verify /></Suspense>;
}
