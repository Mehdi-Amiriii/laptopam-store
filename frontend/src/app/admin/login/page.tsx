"use client";

import { useState } from "react";
import { Loader2, Lock, Store } from "lucide-react";
import { adminFetch } from "@/lib/admin";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminFetch("/login", { method: "POST", json: { password } });
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = next && next.startsWith("/admin") ? next : "/admin";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-5 p-8">
        <div className="text-center">
          <span className="bg-brand-gradient mx-auto grid size-14 place-items-center rounded-2xl text-white shadow-lg shadow-brand-500/30">
            <Store className="size-7" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-ink-950">ورود به پنل مدیریت</h1>
          <p className="mt-1 text-sm text-slate-500">لپ‌تاپم — خدمات لپ‌تاپ احمدی‌پور</p>
        </div>
        <label className="block">
          <span className="field-label">رمز عبور</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus className="field ltr" />
        </label>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />} ورود
        </button>
      </form>
    </div>
  );
}
