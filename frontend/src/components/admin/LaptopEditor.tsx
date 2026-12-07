"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, ExternalLink, ImagePlus, Loader2, Save, Trash2, XCircle,
} from "lucide-react";
import type { TestCheck } from "@/lib/api";
import { adminFetch } from "@/lib/admin";
import { faNumber, toman } from "@/lib/format";
import { Loading, Notice, PageTitle, Toggle } from "./ui";

interface Meta { checks: string[]; grade_notes: Record<string, string> }
interface ImageRow { id: number; url: string }

const EMPTY = {
  brand: "", model: "", serial: "", description: "",
  cpu: "", cpu_tier: 5, cpu_gen: 8, cpu_cores: 4, ram_gb: 8, ram_max_gb: 16, storage_gb: 256, storage_type: "NVMe SSD",
  gpu: "Intel UHD 620", gpu_dedicated: false, screen_inch: 14, screen_res: "FHD", touch: false, backlit: true, weight_kg: 1.5,
  color: "#2f3238", grade: "B", grade_notes: "", battery_health: 88, battery_cycles: 200, test_report: [] as TestCheck[],
  price: 0, new_price: 0, warranty_months: 3, featured: false, published: true, status: "available",
};
type Form = typeof EMPTY;

const CHECK_STYLES: Record<string, string> = {
  ok: "bg-emerald-500 text-white",
  warn: "bg-amber-500 text-white",
  fail: "bg-rose-500 text-white",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-6">
      <h2 className="mb-5 font-bold text-ink-950">{title}</h2>
      {children}
    </section>
  );
}

export function LaptopEditor({ id }: { id?: number }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(id ? null : EMPTY);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    adminFetch<Meta>("/meta").then((m) => {
      setMeta(m);
      if (!id) {
        setForm((f) => f && f.test_report.length === 0
          ? { ...f, test_report: m.checks.map((name) => ({ name, status: "ok", note: "" })) } : f);
      }
    }).catch(() => {});
    if (id) {
      adminFetch<Form & { slug: string; image_rows: ImageRow[] }>(`/laptops/${id}`).then((data) => {
        const { slug: s, image_rows, ...rest } = data;
        setSlug(s);
        setImages(image_rows);
        setForm({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, rest[k as keyof Form]])) } as Form);
      }).catch((e) => setMessage({ kind: "error", text: e.message }));
    }
  }, [id]);

  if (!form) return message ? <Notice kind="error">{message.text}</Notice> : <Loading />;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm({ ...form, [key]: value });
  const text = (key: keyof Form) => ({
    value: String(form[key] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(key, e.target.value as never),
  });
  const num = (key: keyof Form) => ({
    type: "number" as const,
    value: String(form[key] ?? 0),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(key, Number(e.target.value) as never),
  });

  function setCheck(index: number, patch: Partial<TestCheck>) {
    set("test_report", form!.test_report.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      if (id) {
        await adminFetch(`/laptops/${id}`, { method: "PUT", json: form });
        setMessage({ kind: "success", text: "تغییرات ذخیره شد." });
      } else {
        const created = await adminFetch<{ id: number }>("/laptops", { method: "POST", json: form });
        router.replace(`/admin/laptops/${created.id}?created=1`);
        return;
      }
    } catch (e) {
      setMessage({ kind: "error", text: (e as Error).message });
    }
    setSaving(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function upload(files: FileList | null) {
    if (!id || !files?.length) return;
    setUploading(true);
    const body = new FormData();
    Array.from(files).forEach((file) => body.append("files", file));
    try {
      await adminFetch(`/laptops/${id}/images`, { method: "POST", body });
      const data = await adminFetch<{ image_rows: ImageRow[] }>(`/laptops/${id}`);
      setImages(data.image_rows);
    } catch (e) {
      setMessage({ kind: "error", text: (e as Error).message });
    }
    setUploading(false);
  }

  async function removeImage(imageId: number) {
    await adminFetch(`/images/${imageId}`, { method: "DELETE" });
    setImages(images.filter((img) => img.id !== imageId));
  }

  async function move(index: number, delta: number) {
    const next = [...images];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setImages(next);
    await adminFetch(`/laptops/${id}/images/order`, { method: "PUT", json: { ids: next.map((i) => i.id) } });
  }

  async function remove() {
    if (!id || !confirm("این لپ‌تاپ حذف شود؟")) return;
    const result = await adminFetch<{ archived: boolean }>(`/laptops/${id}`, { method: "DELETE" });
    if (result.archived) alert("این دستگاه در سفارش‌ها استفاده شده؛ به‌جای حذف، از سایت مخفی شد.");
    router.replace("/admin/laptops");
  }

  const saving_percent = form.new_price > 0 ? Math.round(100 * (1 - form.price / form.new_price)) : 0;

  return (
    <>
      <Link href="/admin/laptops" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"><ChevronRight className="size-4" /> لپ‌تاپ‌ها</Link>
      <PageTitle
        title={id ? `${form.brand} ${form.model}` : "افزودن لپ‌تاپ"}
        subtitle={id ? `سریال ${form.serial || "—"}` : "پس از ذخیره می‌توانید عکس‌ها را اضافه کنید"}
        actions={<>
          {slug && form.published && <a href={`/laptops/${slug}`} target="_blank" className="btn-secondary px-3"><ExternalLink className="size-4" /> صفحه‌ی محصول</a>}
          {id && <button type="button" onClick={remove} className="btn-secondary px-3 text-rose-600"><Trash2 className="size-4" /> حذف</button>}
          <button type="button" onClick={save} disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} ذخیره
          </button>
        </>}
      />
      {message && <div className="mb-4"><Notice kind={message.kind}>{message.text}</Notice></div>}

      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Section title="اطلاعات اصلی">
            <div className="grid gap-4 sm:grid-cols-3">
              <label><span className="field-label">برند *</span><input {...text("brand")} list="brands" className="field ltr" /></label>
              <label><span className="field-label">مدل *</span><input {...text("model")} className="field ltr" /></label>
              <label><span className="field-label">شماره سریال</span><input {...text("serial")} className="field ltr font-mono" /></label>
              <label className="sm:col-span-3"><span className="field-label">توضیحات</span>
                <textarea {...text("description")} rows={3} className="field resize-none" placeholder="نکات مهم، متعلقات همراه، کاربرد مناسب…" /></label>
            </div>
            <datalist id="brands">{["Lenovo", "Dell", "HP", "Apple", "Microsoft", "Asus", "Acer"].map((b) => <option key={b} value={b} />)}</datalist>
          </Section>

          <Section title="مشخصات فنی">
            <div className="grid gap-4 sm:grid-cols-4">
              <label className="sm:col-span-2"><span className="field-label">پردازنده</span><input {...text("cpu")} className="field ltr" placeholder="Core i5-8350U" /></label>
              <label><span className="field-label">سطح پردازنده</span>
                <select {...num("cpu_tier")} className="field">{[3, 5, 7, 9].map((t) => <option key={t} value={t}>i{t} / Ryzen {t}</option>)}</select></label>
              <label><span className="field-label">نسل</span><input {...num("cpu_gen")} className="field" /></label>
              <label><span className="field-label">تعداد هسته</span><input {...num("cpu_cores")} className="field" /></label>
              <label><span className="field-label">رم (GB)</span><input {...num("ram_gb")} className="field" /></label>
              <label><span className="field-label">حداکثر رم</span><input {...num("ram_max_gb")} className="field" /></label>
              <label><span className="field-label">حافظه (GB)</span><input {...num("storage_gb")} className="field" /></label>
              <label><span className="field-label">نوع حافظه</span>
                <select {...text("storage_type")} className="field">{["NVMe SSD", "SSD", "HDD", "eMMC"].map((t) => <option key={t}>{t}</option>)}</select></label>
              <label className="sm:col-span-2"><span className="field-label">گرافیک</span><input {...text("gpu")} className="field ltr" /></label>
              <label><span className="field-label">اندازه صفحه (اینچ)</span><input {...num("screen_inch")} step="0.1" className="field" /></label>
              <label><span className="field-label">رزولوشن</span>
                <select {...text("screen_res")} className="field">{["HD", "FHD", "QHD", "4K"].map((t) => <option key={t}>{t}</option>)}</select></label>
              <label><span className="field-label">وزن (کیلو)</span><input {...num("weight_kg")} step="0.01" className="field" /></label>
              <label><span className="field-label">رنگ بدنه</span><input type="color" value={form.color} onChange={(e) => set("color", e.target.value)} className="field h-[46px] p-1" /></label>
            </div>
            <div className="mt-5 flex flex-wrap gap-6">
              <Toggle checked={form.gpu_dedicated} onChange={(v) => set("gpu_dedicated", v)} label="گرافیک مجزا" />
              <Toggle checked={form.touch} onChange={(v) => set("touch", v)} label="صفحه لمسی" />
              <Toggle checked={form.backlit} onChange={(v) => set("backlit", v)} label="کیبورد نوردار" />
            </div>
          </Section>

          <Section title="شناسنامه: وضعیت و تست">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <span className="field-label">گرید ظاهری</span>
                <div className="flex gap-2">
                  {(["A", "B", "C"] as const).map((g) => (
                    <button key={g} type="button" onClick={() => setForm({ ...form, grade: g, grade_notes: meta?.grade_notes[g] ?? form.grade_notes })}
                      className={`flex-1 rounded-xl py-3 text-lg font-bold transition ${form.grade === g
                        ? g === "A" ? "bg-emerald-500 text-white" : g === "B" ? "bg-blue-500 text-white" : "bg-amber-500 text-white"
                        : "bg-slate-100 text-slate-500"}`}>{g}</button>
                  ))}
                </div>
              </div>
              <label><span className="field-label">سلامت باتری: {faNumber(form.battery_health)}٪</span>
                <input type="range" min={40} max={100} value={form.battery_health} onChange={(e) => set("battery_health", Number(e.target.value))} className="mt-3 w-full accent-brand-500" /></label>
              <label className="sm:col-span-2"><span className="field-label">توضیح وضعیت ظاهری</span>
                <input {...text("grade_notes")} className="field" /></label>
              <label><span className="field-label">سیکل شارژ</span><input {...num("battery_cycles")} className="field" /></label>
            </div>

            <h3 className="mb-3 mt-6 text-sm font-bold text-slate-700">گزارش تست</h3>
            <ul className="space-y-2">
              {form.test_report.map((check, index) => (
                <li key={check.name} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2.5">
                  <span className="min-w-44 flex-1 text-sm">{check.name}</span>
                  <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-200">
                    {(["ok", "warn", "fail"] as const).map((status) => (
                      <button key={status} type="button" onClick={() => setCheck(index, { status })}
                        className={`px-2.5 py-1.5 ${check.status === status ? CHECK_STYLES[status] : "bg-white text-slate-400"}`}>
                        {status === "ok" ? <CheckCircle2 className="size-4" /> : status === "warn" ? <AlertTriangle className="size-4" /> : <XCircle className="size-4" />}
                      </button>
                    ))}
                  </div>
                  {check.status !== "ok" && (
                    <input value={check.note} onChange={(e) => setCheck(index, { note: e.target.value })} placeholder="توضیح" className="field basis-full py-2" />
                  )}
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <div className="space-y-6 xl:sticky xl:top-8">
          <Section title="قیمت و فروش">
            <div className="space-y-4">
              <label className="block"><span className="field-label">قیمت فروش (تومان) *</span><input {...num("price")} className="field" />
                <span className="mt-1 block text-xs text-slate-500">{toman(form.price)}</span></label>
              <label className="block"><span className="field-label">قیمت معادل نو (برای نمایش صرفه‌جویی)</span><input {...num("new_price")} className="field" />
                {saving_percent > 0 && <span className="mt-1 block text-xs text-emerald-600">{faNumber(saving_percent)}٪ ارزان‌تر از نو</span>}</label>
              <label className="block"><span className="field-label">گارانتی (ماه)</span><input {...num("warranty_months")} className="field" /></label>
              <label className="block"><span className="field-label">وضعیت موجودی</span>
                <select {...text("status")} className="field">
                  <option value="available">موجود</option><option value="reserved">رزرو</option><option value="sold">فروخته‌شده</option>
                </select></label>
              <div className="space-y-3 pt-2">
                <Toggle checked={form.published} onChange={(v) => set("published", v)} label="نمایش در سایت" />
                <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="پیشنهاد ویژه (صفحه‌ی اصلی)" />
              </div>
            </div>
          </Section>

          <Section title="عکس‌ها">
            {!id ? (
              <p className="text-sm text-slate-500">ابتدا لپ‌تاپ را ذخیره کنید؛ سپس می‌توانید عکس‌ها را بارگذاری کنید.</p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {images.map((img, index) => (
                    <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="size-full object-cover" />
                      {index === 0 && <span className="absolute right-1 top-1 rounded bg-brand-500 px-1.5 text-[10px] text-white">کاور</span>}
                      <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-1 opacity-0 transition group-hover:opacity-100">
                        <button type="button" onClick={() => move(index, -1)} className="text-white"><ArrowRight className="size-4" /></button>
                        <button type="button" onClick={() => removeImage(img.id)} className="text-rose-300"><Trash2 className="size-4" /></button>
                        <button type="button" onClick={() => move(index, 1)} className="text-white"><ArrowLeft className="size-4" /></button>
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading}
                    onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
                    className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 transition hover:border-brand-400 hover:text-brand-500">
                    {uploading ? <Loader2 className="size-6 animate-spin" /> : <span className="text-center text-xs"><ImagePlus className="mx-auto mb-1 size-6" />افزودن</span>}
                  </button>
                </div>
                <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
                <p className="mt-3 text-[11px] leading-5 text-slate-400">عکس‌ها خودکار فشرده و به WebP تبدیل می‌شوند. عکس اول، کاور محصول است. می‌توانید فایل‌ها را بکشید و رها کنید.</p>
              </>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
