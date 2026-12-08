"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { postJSON } from "@/lib/api";
import type { Address } from "@/lib/auth";

export const PROVINCES = [
  "تهران", "البرز", "اصفهان", "فارس", "خراسان رضوی", "آذربایجان شرقی", "آذربایجان غربی", "اردبیل", "ایلام", "بوشهر",
  "چهارمحال و بختیاری", "خراسان جنوبی", "خراسان شمالی", "خوزستان", "زنجان", "سمنان", "سیستان و بلوچستان", "قزوین",
  "قم", "کردستان", "کرمان", "کرمانشاه", "کهگیلویه و بویراحمد", "گلستان", "گیلان", "لرستان", "مازندران", "مرکزی",
  "هرمزگان", "همدان", "یزد",
];

type Draft = Omit<Address, "id">;

export const EMPTY_ADDRESS: Draft = {
  title: "خانه", receiver: "", phone: "", province: "", city: "", address: "", postal_code: "", is_default: false,
};

export function AddressForm({ initial, onDone, onCancel }: {
  initial?: Address; onDone: () => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial ? { ...initial } : EMPTY_ADDRESS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setDraft({ ...draft, [key]: e.target.value });

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          if (initial) await postJSON(`/api/account/addresses/${initial.id}`, draft, "PUT");
          else await postJSON("/api/account/addresses", draft);
          onDone();
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <label><span className="field-label">عنوان</span><input value={draft.title} onChange={set("title")} className="field" placeholder="خانه / محل کار" /></label>
      <label><span className="field-label">نام گیرنده</span><input required value={draft.receiver} onChange={set("receiver")} className="field" /></label>
      <label><span className="field-label">موبایل گیرنده</span><input required value={draft.phone} onChange={set("phone")} inputMode="tel" className="field" /></label>
      <label><span className="field-label">استان</span>
        <select required value={draft.province} onChange={set("province")} className="field">
            <option value="" disabled>انتخاب استان…</option>
            {PROVINCES.map((p) => <option key={p}>{p}</option>)}
          </select></label>
      <label><span className="field-label">شهر</span><input required value={draft.city} onChange={set("city")} className="field" /></label>
      <label><span className="field-label">کد پستی ۱۰ رقمی</span><input required value={draft.postal_code} onChange={set("postal_code")} inputMode="numeric" className="field ltr text-right" /></label>
      <label className="sm:col-span-2"><span className="field-label">نشانی کامل</span>
        <textarea required minLength={10} rows={2} value={draft.address} onChange={set("address")} className="field resize-none" /></label>
      <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
        <input type="checkbox" checked={draft.is_default} onChange={(e) => setDraft({ ...draft, is_default: e.target.checked })} className="size-4 accent-brand-500" />
        نشانی پیش‌فرض
      </label>
      {error && <p className="text-sm text-rose-600 sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={busy} className="btn-primary">{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} ذخیره</button>
        <button type="button" onClick={onCancel} className="btn-secondary">انصراف</button>
      </div>
    </form>
  );
}
