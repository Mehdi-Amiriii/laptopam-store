"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft, ArrowRight, BatteryFull, Box, Briefcase, Check, Code2, Feather, Gamepad2, GraduationCap, Loader2,
  Palette, RotateCcw, Sparkles,
} from "lucide-react";
import { USAGE_LABELS, type Laptop, type UsageKey } from "@/lib/api";
import { faNumber, toman } from "@/lib/format";
import { GradeBadge, BatteryChip } from "./Badges";
import { LaptopMedia } from "./ProductMedia";

const USAGE_OPTIONS: { key: UsageKey; icon: typeof Briefcase; hint: string }[] = [
  { key: "office", icon: Briefcase, hint: "اینترنت، ورد، اکسل، فیلم" },
  { key: "student", icon: GraduationCap, hint: "کلاس آنلاین، پروژه، جابه‌جایی زیاد" },
  { key: "programming", icon: Code2, hint: "VS Code، داکر، چند برنامه هم‌زمان" },
  { key: "design", icon: Palette, hint: "فتوشاپ، ایلاستریتور، فیگما" },
  { key: "cad", icon: Box, hint: "اتوکد، سالیدورکس، تری‌دی مکس" },
  { key: "gaming", icon: Gamepad2, hint: "بازی‌های سبک و قدیمی‌تر" },
];

const STEPS = ["کاربرد", "بودجه", "اولویت‌ها"];

function MatchRing({ value }: { value: number }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative grid size-16 place-items-center">
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
        <circle cx="26" cy="26" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="5" />
        <circle cx="26" cy="26" r={radius} fill="none" stroke="url(#match)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value / 100)} />
        <defs>
          <linearGradient id="match"><stop offset="0%" stopColor="#6c63ff" /><stop offset="100%" stopColor="#3ea1ff" /></linearGradient>
        </defs>
      </svg>
      <span className="text-sm font-bold text-ink-950">{faNumber(value)}٪</span>
    </div>
  );
}

export function Finder() {
  const [step, setStep] = useState(0);
  const [usages, setUsages] = useState<UsageKey[]>([]);
  const [budget, setBudget] = useState(50_000_000);
  const [portable, setPortable] = useState(false);
  const [battery, setBattery] = useState(false);
  const [results, setResults] = useState<Laptop[] | null>(null);
  const [loading, setLoading] = useState(false);

  function toggleUsage(key: UsageKey) {
    setUsages((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  }

  async function search() {
    setLoading(true);
    const response = await fetch("/api/finder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usages, budget, portable, min_battery: battery ? 88 : null }),
    });
    setResults(response.ok ? await response.json() : []);
    setLoading(false);
  }

  function restart() {
    setResults(null);
    setStep(0);
  }

  if (results) {
    return (
      <div className="mt-10 animate-fade-up">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-ink-950">
            {results.length ? `${faNumber(results.length)} پیشنهاد برای شما` : "فعلاً دستگاه مناسبی موجود نیست"}
          </h2>
          <button type="button" onClick={restart} className="flex items-center gap-1.5 text-sm text-brand-600">
            <RotateCcw className="size-4" /> دوباره
          </button>
        </div>
        {results.length === 0 && (
          <p className="card p-6 text-sm leading-7 text-slate-600">
            بودجه را کمی بیشتر کنید یا از صفحه‌ی «تماس با ما» درخواست دستگاه بدهید تا برایتان پیدا کنیم.
          </p>
        )}
        <div className="stagger space-y-4">
          {results.map((laptop, index) => (
            <Link
              key={laptop.slug}
              href={`/laptops/${laptop.slug}`}
              className={`card group flex flex-col gap-5 p-5 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-500/10 sm:flex-row sm:items-center ${
                index === 0 ? "border-brand-300 ring-4 ring-brand-500/10" : ""
              }`}
            >
              <div className="relative w-full shrink-0 rounded-2xl bg-slate-50 p-4 sm:w-48">
                {index === 0 && (
                  <span className="bg-brand-gradient absolute -top-3 right-3 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow">
                    بهترین انتخاب
                  </span>
                )}
                <LaptopMedia slug={`finder-${laptop.slug}`} brand={laptop.brand} color={laptop.color} images={laptop.images} className="w-full" imageClassName="aspect-[4/3] w-full rounded-xl" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="ltr text-lg font-bold text-ink-950">{laptop.brand} {laptop.model}</span>
                  <GradeBadge grade={laptop.grade} />
                  <BatteryChip health={laptop.battery_health} />
                </div>
                <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {laptop.reasons?.map((reason) => (
                    <li key={reason} className="flex items-center gap-1.5 text-sm text-slate-600">
                      <Check className="size-4 shrink-0 text-emerald-500" /> {reason}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                <MatchRing value={laptop.match ?? 0} />
                <div className="text-left">
                  <div className="text-[11px] text-slate-400">تناسب با نیاز شما</div>
                  <div className="font-bold text-ink-950">{toman(laptop.price)}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="card mt-10 p-6 sm:p-8">
      {/* Progress */}
      <div className="mb-8 flex items-center gap-3">
        {STEPS.map((label, index) => (
          <div key={label} className="flex flex-1 items-center gap-3">
            <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition ${
              index < step ? "bg-emerald-500 text-white" : index === step ? "bg-brand-gradient text-white shadow-lg shadow-brand-500/30" : "bg-slate-100 text-slate-400"
            }`}>
              {index < step ? <Check className="size-4" /> : faNumber(index + 1)}
            </span>
            <span className={`hidden text-sm sm:block ${index === step ? "font-bold text-ink-950" : "text-slate-400"}`}>{label}</span>
            {index < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded ${index < step ? "bg-emerald-500" : "bg-slate-100"}`} />}
          </div>
        ))}
      </div>

      <div key={step} className="animate-fade-up">
        {step === 0 && (
          <>
            <h2 className="text-xl font-bold text-ink-950">بیشتر برای چه کاری استفاده می‌کنی؟</h2>
            <p className="mt-1 text-sm text-slate-500">می‌توانی چند مورد انتخاب کنی.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {USAGE_OPTIONS.map(({ key, icon: Icon, hint }) => {
                const selected = usages.includes(key);
                return (
                  <button key={key} type="button" onClick={() => toggleUsage(key)}
                    className={`relative rounded-2xl border p-4 text-right transition ${
                      selected ? "border-brand-500 bg-brand-50 ring-4 ring-brand-500/10" : "border-slate-200 hover:border-brand-200 hover:bg-slate-50"
                    }`}>
                    {selected && <Check className="absolute left-3 top-3 size-5 text-brand-500" />}
                    <Icon className={`size-7 ${selected ? "text-brand-500" : "text-slate-400"}`} />
                    <div className="mt-3 font-bold text-ink-950">{USAGE_LABELS[key]}</div>
                    <div className="mt-1 text-xs text-slate-500">{hint}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-xl font-bold text-ink-950">حدوداً چقدر می‌خواهی خرج کنی؟</h2>
            <div className="mt-10 text-center">
              <div className="text-4xl font-bold text-ink-950">{faNumber(budget / 1_000_000)} <span className="text-lg text-slate-500">میلیون تومان</span></div>
              <input type="range" min={25_000_000} max={100_000_000} step={1_000_000} value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="mt-8 w-full accent-brand-500" />
              <div className="mt-2 flex justify-between text-xs text-slate-400">
                <span>۲۵ میلیون</span><span>۱۰۰ میلیون</span>
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-xl font-bold text-ink-950">چه چیزی برایت مهم‌تر است؟</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { value: portable, set: setPortable, icon: Feather, title: "سبک و قابل حمل", hint: "هر روز با خودم جابه‌جا می‌کنم" },
                { value: battery, set: setBattery, icon: BatteryFull, title: "باتری قوی", hint: "زیاد بدون شارژر کار می‌کنم" },
              ].map(({ value, set, icon: Icon, title, hint }) => (
                <button key={title} type="button" onClick={() => set(!value)}
                  className={`flex items-center gap-4 rounded-2xl border p-5 text-right transition ${
                    value ? "border-brand-500 bg-brand-50 ring-4 ring-brand-500/10" : "border-slate-200 hover:border-brand-200"
                  }`}>
                  <Icon className={`size-8 ${value ? "text-brand-500" : "text-slate-400"}`} />
                  <span>
                    <span className="block font-bold text-ink-950">{title}</span>
                    <span className="text-xs text-slate-500">{hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0}
          className="flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100 disabled:invisible">
          <ArrowRight className="size-4" /> قبلی
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)} disabled={step === 0 && usages.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-ink-950 px-6 py-3 text-sm font-medium text-white disabled:opacity-40">
            بعدی <ArrowLeft className="size-4" />
          </button>
        ) : (
          <button type="button" onClick={search} disabled={loading}
            className="bg-brand-gradient flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium text-white shadow-lg shadow-brand-500/30">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            پیدا کن
          </button>
        )}
      </div>
    </div>
  );
}
