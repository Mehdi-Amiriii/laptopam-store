"use client";

import { useEffect, useRef, useState } from "react";
import { EyeOff, ImagePlus, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import type { Accessory } from "@/lib/api";
import { adminFetch } from "@/lib/admin";
import { faNumber, toman } from "@/lib/format";
import { AccessoryMedia } from "@/components/ProductMedia";
import { Loading, Notice, PageTitle, Toggle } from "@/components/admin/ui";

interface Meta { accessory_categories: string[]; accessory_icons: string[] }

const EMPTY = {
  name: "", category: "", description: "", price: 0, old_price: 0, stock: 0, compatible: ["*"] as string[],
  icon: "package", upgrade_kind: "" as Accessory["upgrade_kind"], published: true,
};

function Editor({ item, meta, onClose, onSaved }: {
  item: Accessory | null; meta: Meta; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState(item ? {
    name: item.name, category: item.category, description: item.description, price: item.price, old_price: item.old_price,
    stock: item.stock, compatible: item.compatible, icon: item.icon, upgrade_kind: item.upgrade_kind, published: item.published,
  } : EMPTY);
  const [image, setImage] = useState(item?.image ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  async function save() {
    setBusy(true);
    setError("");
    try {
      let id = item?.id;
      if (id) await adminFetch(`/accessories/${id}`, { method: "PUT", json: form });
      else id = (await adminFetch<{ id: number }>("/accessories", { method: "POST", json: form })).id;
      if (pendingFile) {
        const body = new FormData();
        body.append("file", pendingFile);
        await adminFetch(`/accessories/${id}/image`, { method: "POST", body });
      }
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const universal = form.compatible.includes("*");

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink-950/50 p-4" onClick={onClose}>
      <div className="animate-fade-up w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">{item ? "ویرایش کالا" : "کالای جدید"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="size-5" /></button>
        </div>
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <button type="button" onClick={() => fileInput.current?.click()} className="relative aspect-square overflow-hidden rounded-2xl ring-1 ring-slate-200">
            <AccessoryMedia image={image} icon={form.icon} name={form.name} />
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/50 py-1 text-[11px] text-white"><ImagePlus className="size-3.5" /> عکس</span>
          </button>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) { setPendingFile(file); setImage(URL.createObjectURL(file)); }
          }} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="field-label">نام کالا *</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" /></label>
            <label><span className="field-label">دسته *</span>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} list="acc-cats" className="field" /></label>
            <label><span className="field-label">آیکون (اگر عکس ندارد)</span>
              <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="field">
                {meta.accessory_icons.map((i) => <option key={i}>{i}</option>)}
              </select></label>
          </div>
        </div>
        <datalist id="acc-cats">{meta.accessory_categories.map((c) => <option key={c} value={c} />)}</datalist>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label><span className="field-label">قیمت (تومان) *</span>
            <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="field" /></label>
          <label><span className="field-label">قیمت قبل از تخفیف</span>
            <input type="number" value={form.old_price} onChange={(e) => setForm({ ...form, old_price: Number(e.target.value) })} className="field" /></label>
          <label><span className="field-label">موجودی</span>
            <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="field" /></label>
          <label className="sm:col-span-3"><span className="field-label">توضیحات</span>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field resize-none" /></label>
          <label><span className="field-label">ارتقای لپ‌تاپ</span>
            <select value={form.upgrade_kind} onChange={(e) => setForm({ ...form, upgrade_kind: e.target.value as Accessory["upgrade_kind"] })} className="field">
              <option value="">خیر</option><option value="ram">رم</option><option value="ssd">SSD</option>
            </select></label>
          <label className="sm:col-span-2"><span className="field-label">سازگار با برندها</span>
            <input value={universal ? "" : form.compatible.join(", ")} disabled={universal}
              onChange={(e) => setForm({ ...form, compatible: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
              placeholder={universal ? "همه‌ی لپ‌تاپ‌ها" : "Dell, Lenovo"} className="field ltr" /></label>
        </div>
        <div className="mt-4 flex flex-wrap gap-6">
          <Toggle checked={universal} onChange={(v) => setForm({ ...form, compatible: v ? ["*"] : [] })} label="سازگار با همه" />
          <Toggle checked={form.published} onChange={(v) => setForm({ ...form, published: v })} label="نمایش در سایت" />
        </div>
        {error && <div className="mt-4"><Notice kind="error">{error}</Notice></div>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">انصراف</button>
          <button type="button" onClick={save} disabled={busy} className="btn-primary">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} ذخیره
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAccessoriesPage() {
  const [items, setItems] = useState<Accessory[] | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [editing, setEditing] = useState<Accessory | "new" | null>(null);

  const load = () => adminFetch<Accessory[]>("/accessories").then(setItems).catch(() => {});
  useEffect(() => {
    load();
    adminFetch<Meta>("/meta").then(setMeta).catch(() => {});
  }, []);

  async function remove(item: Accessory) {
    if (!confirm(`«${item.name}» حذف شود؟`)) return;
    await adminFetch(`/accessories/${item.id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      <PageTitle title="لوازم جانبی" subtitle="کالاهای دارای موجودی تعدادی (رم، SSD، شارژر، کیف و…)"
        actions={<button type="button" onClick={() => setEditing("new")} className="btn-primary"><Plus className="size-4" /> کالای جدید</button>} />
      {!items ? <Loading /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-slate-50 text-right text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">کالا</th>
                <th className="px-4 py-3 font-medium">دسته</th>
                <th className="px-4 py-3 font-medium">قیمت</th>
                <th className="px-4 py-3 font-medium">موجودی</th>
                <th className="w-24 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <AccessoryMedia image={item.image} icon={item.icon} name={item.name} size="sm" />
                      <span className="font-medium text-ink-950">{item.name}</span>
                      {item.upgrade_kind && <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-600">ارتقا</span>}
                      {!item.published && <EyeOff className="size-4 text-slate-400" />}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{item.category}</td>
                  <td className="px-4 py-3 font-medium">{toman(item.price)}</td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${item.stock === 0 ? "text-rose-600" : item.stock <= 3 ? "text-amber-600" : "text-emerald-600"}`}>{faNumber(item.stock)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setEditing(item)} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><Pencil className="size-4" /></button>
                      <button type="button" onClick={() => remove(item)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="size-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && meta && (
        <Editor item={editing === "new" ? null : editing} meta={meta} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </>
  );
}
