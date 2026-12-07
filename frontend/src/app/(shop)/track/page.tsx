"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PackageSearch } from "lucide-react";

export default function TrackPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form
        className="card space-y-4 p-8"
        onSubmit={(event) => {
          event.preventDefault();
          const clean = code.trim().toUpperCase();
          router.push(`/order/${encodeURIComponent(clean)}?phone=${encodeURIComponent(phone.trim())}`);
        }}
      >
        <div className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-500">
            <PackageSearch className="size-8" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-ink-950">پیگیری سفارش</h1>
          <p className="mt-2 text-sm text-slate-500">کد سفارش را از صفحه‌ی تأیید خرید یا فاکتور بردارید.</p>
        </div>
        <label className="block">
          <span className="field-label">کد سفارش</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="RT-2612xxxxx" className="field ltr text-center font-mono" />
        </label>
        <label className="block">
          <span className="field-label">شماره موبایل ثبت‌شده</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="۰۹۱۲۳۴۵۶۷۸۹" className="field text-center" />
        </label>
        <button type="submit" className="btn-primary w-full py-3.5">پیگیری</button>
      </form>
    </div>
  );
}
