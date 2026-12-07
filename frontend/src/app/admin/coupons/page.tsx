"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { adminFetch } from "@/lib/admin";
import { faNumber, toman } from "@/lib/format";
import { Loading, Notice, PageTitle, Toggle } from "@/components/admin/ui";

interface Coupon {
  code: string; kind: "percent" | "fixed"; value: number; min_total: number; max_discount: number;
  max_uses: number; uses: number; expires_at: string | null; active: number | boolean;
}

const EMPTY: Coupon = { code: "", kind: "percent", value: 10, min_total: 0, max_discount: 0, max_uses: 0, uses: 0, expires_at: null, active: true };

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [form, setForm] = useState<Coupon>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = () => adminFetch<Coupon[]>("/coupons").then(setCoupons).catch(() => {});
  useEffect(() => { load(); }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminFetch("/coupons", { method: "POST", json: { ...form, active: !!form.active, expires_at: form.expires_at || null } });
      setForm(EMPTY);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <PageTitle title="کدهای تخفیف" subtitle="کد تخفیف درصدی یا مبلغی، با سقف و محدودیت استفاده" />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_360px]">
        {!coupons ? <Loading /> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="bg-slate-50 text-right text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">کد</th><th className="px-4 py-3 font-medium">تخفیف</th>
                  <th className="px-4 py-3 font-medium">شرایط</th><th className="px-4 py-3 font-medium">استفاده</th><th className="w-24" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr key={c.code} className={c.active ? "" : "opacity-50"}>
                    <td className="ltr px-4 py-3 text-right font-mono font-bold">{c.code}</td>
                    <td className="px-4 py-3">{c.kind === "percent" ? `${faNumber(c.value)}٪` : toman(c.value)}
                      {c.max_discount > 0 && <span className="block text-xs text-slate-400">سقف {toman(c.max_discount)}</span>}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {c.min_total > 0 ? `خرید بالای ${toman(c.min_total)}` : "بدون حداقل"}
                      {c.expires_at && <span className="block">تا {new Date(c.expires_at).toLocaleDateString("fa-IR")}</span>}
                    </td>
                    <td className="px-4 py-3">{faNumber(c.uses)}{c.max_uses > 0 && ` / ${faNumber(c.max_uses)}`}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setForm({ ...c, active: !!c.active })} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><Pencil className="size-4" /></button>
                        <button type="button" onClick={async () => { if (confirm("حذف شود؟")) { await adminFetch(`/coupons/${c.code}`, { method: "DELETE" }); load(); } }}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={save} className="card space-y-3 p-6">
          <h2 className="flex items-center gap-2 font-bold"><Plus className="size-4" /> {coupons?.some((c) => c.code === form.code) ? "ویرایش کد" : "کد جدید"}</h2>
          <label className="block"><span className="field-label">کد</span>
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="field ltr font-mono" placeholder="YALDA" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="field-label">نوع</span>
              <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Coupon["kind"] })} className="field">
                <option value="percent">درصدی</option><option value="fixed">مبلغ ثابت</option></select></label>
            <label><span className="field-label">{form.kind === "percent" ? "درصد" : "مبلغ (تومان)"}</span>
              <input type="number" required min={1} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="field" /></label>
            <label><span className="field-label">حداقل خرید</span>
              <input type="number" value={form.min_total} onChange={(e) => setForm({ ...form, min_total: Number(e.target.value) })} className="field" /></label>
            <label><span className="field-label">سقف تخفیف</span>
              <input type="number" value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: Number(e.target.value) })} className="field" /></label>
            <label><span className="field-label">حداکثر دفعات</span>
              <input type="number" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: Number(e.target.value) })} className="field" /></label>
            <label><span className="field-label">انقضا</span>
              <input type="date" value={form.expires_at?.slice(0, 10) ?? ""} onChange={(e) => setForm({ ...form, expires_at: e.target.value || null })} className="field" /></label>
          </div>
          <p className="text-[11px] text-slate-400">۰ یعنی بدون محدودیت.</p>
          <Toggle checked={!!form.active} onChange={(v) => setForm({ ...form, active: v })} label="فعال" />
          {error && <Notice kind="error">{error}</Notice>}
          <button type="submit" disabled={busy} className="btn-primary w-full">{busy && <Loader2 className="size-4 animate-spin" />} ذخیره</button>
        </form>
      </div>
    </>
  );
}
