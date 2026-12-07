"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Repeat } from "lucide-react";
import { faNumber, toman } from "@/lib/format";

const BRANDS = ["Dell", "Lenovo", "HP", "Apple", "Asus", "Acer", "سایر"];
const TIERS = [
  { value: 3, label: "Core i3 / Ryzen 3" },
  { value: 5, label: "Core i5 / Ryzen 5" },
  { value: 7, label: "Core i7 / Ryzen 7" },
  { value: 9, label: "Core i9 / Ryzen 9" },
];
const CONDITIONS = [
  { value: "A", label: "در حد نو" },
  { value: "B", label: "خط و خش جزئی" },
  { value: "C", label: "کارکرده‌ی واضح" },
];

function Segmented<T extends string | number>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button key={String(option.value)} type="button" onClick={() => onChange(option.value)}
          className={`rounded-xl border px-3.5 py-2 text-sm transition ${
            value === option.value ? "border-brand-500 bg-brand-500 text-white" : "border-slate-200 text-slate-600 hover:border-brand-200"
          }`}>
          <span className={typeof option.value === "number" ? "ltr" : ""}>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

export function TradeInForm() {
  const [brand, setBrand] = useState("Dell");
  const [age, setAge] = useState(5);
  const [tier, setTier] = useState(5);
  const [ram, setRam] = useState(8);
  const [condition, setCondition] = useState("B");
  const [works, setWorks] = useState(true);
  const [estimate, setEstimate] = useState<{ estimate: number; range: [number, number] } | null>(null);
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState<"idle" | "sending" | "done" | "error">("idle");

  const payload = { brand, age_years: age, cpu_tier: tier, ram_gb: ram, condition, works };

  // Live estimate as the user changes answers
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/tradein/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data && setEstimate(data))
      .catch(() => {});
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, age, tier, ram, condition, works]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSent("sending");
    const response = await fetch("/api/tradein/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, contact: phone }),
    });
    setSent(response.ok ? "done" : "error");
  }

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="card space-y-6 p-6 sm:p-8">
        <div>
          <h3 className="mb-2.5 text-sm font-bold text-ink-950">برند</h3>
          <Segmented options={BRANDS.map((b) => ({ value: b, label: b }))} value={brand} onChange={setBrand} />
        </div>
        <div>
          <h3 className="mb-2.5 text-sm font-bold text-ink-950">پردازنده</h3>
          <Segmented options={TIERS} value={tier} onChange={setTier} />
        </div>
        <div>
          <h3 className="mb-2.5 text-sm font-bold text-ink-950">رم</h3>
          <Segmented options={[4, 8, 16, 32].map((r) => ({ value: r, label: `${faNumber(r)} گیگ` }))} value={ram} onChange={setRam} />
        </div>
        <div>
          <h3 className="mb-2.5 flex justify-between text-sm font-bold text-ink-950">
            <span>چند سال از خریدش گذشته؟</span>
            <span className="text-brand-600">{faNumber(age)} سال</span>
          </h3>
          <input type="range" min={0} max={12} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>
        <div>
          <h3 className="mb-2.5 text-sm font-bold text-ink-950">وضعیت ظاهری</h3>
          <Segmented options={CONDITIONS} value={condition} onChange={setCondition} />
        </div>
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input type="checkbox" checked={works} onChange={(e) => setWorks(e.target.checked)} className="size-5 accent-brand-500" />
          دستگاه کاملاً سالم کار می‌کند
        </label>
      </div>

      <div className="relative h-fit overflow-hidden rounded-3xl bg-ink-950 p-7 text-white lg:sticky lg:top-24">
        <div className="absolute -left-16 -top-16 size-56 rounded-full bg-brand-500/30 blur-3xl" />
        <Repeat className="relative size-8 text-brand-400" />
        <p className="relative mt-4 text-sm text-slate-300">قیمت تقریبی لپ‌تاپ شما</p>
        <div key={estimate?.estimate} className="relative mt-2 animate-fade-up text-3xl font-bold">
          {estimate ? toman(estimate.estimate) : "…"}
        </div>
        {estimate && (
          <p className="relative mt-1 text-xs text-slate-400">
            بازه: {toman(estimate.range[0])} تا {toman(estimate.range[1])}
          </p>
        )}

        {sent === "done" ? (
          <p className="relative mt-6 flex items-center gap-2 rounded-xl bg-emerald-500/15 p-3 text-sm text-emerald-300">
            <CheckCircle2 className="size-5" /> ثبت شد؛ به‌زودی با شما تماس می‌گیریم.
          </p>
        ) : (
          <form onSubmit={submit} className="relative mt-6 space-y-2">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="شماره موبایل برای قیمت قطعی"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-brand-400" />
            {sent === "error" && <p className="text-xs text-rose-300">شماره موبایل معتبر نیست.</p>}
            <button type="submit" disabled={sent === "sending"} className="bg-brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium">
              {sent === "sending" && <Loader2 className="size-4 animate-spin" />}
              درخواست قیمت قطعی
            </button>
          </form>
        )}
        <p className="relative mt-4 text-[11px] leading-5 text-slate-500">
          این عدد تخمینی است و قیمت نهایی پس از بررسی حضوری دستگاه مشخص می‌شود.
        </p>
      </div>
    </div>
  );
}
