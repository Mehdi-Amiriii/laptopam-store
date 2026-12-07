"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Crown, Loader2, Plus, Scale, X } from "lucide-react";
import { USAGE_LABELS, type Laptop, type UsageKey } from "@/lib/api";
import { useStore } from "@/lib/store";
import { faNumber, toman } from "@/lib/format";
import { GradeBadge } from "./Badges";
import { LaptopMedia } from "./ProductMedia";

type Row = { label: string; value: (l: Laptop) => React.ReactNode; score?: (l: Laptop) => number };

const ROWS: Row[] = [
  { label: "قیمت", value: (l) => toman(l.price), score: (l) => -l.price },
  { label: "گرید ظاهری", value: (l) => <GradeBadge grade={l.grade} />, score: (l) => -"ABC".indexOf(l.grade) },
  { label: "سلامت باتری", value: (l) => `${faNumber(l.battery_health)}٪`, score: (l) => l.battery_health },
  { label: "پردازنده", value: (l) => <span className="ltr">{l.cpu}</span>, score: (l) => l.cpu_tier * 10 + l.cpu_gen + l.cpu_cores },
  { label: "رم", value: (l) => `${faNumber(l.ram_gb)} گیگ (تا ${faNumber(l.ram_max_gb)})`, score: (l) => l.ram_gb },
  { label: "حافظه", value: (l) => <>{faNumber(l.storage_gb)} گیگ <span className="ltr">{l.storage_type}</span></>, score: (l) => l.storage_gb },
  { label: "گرافیک", value: (l) => <span className="ltr">{l.gpu}</span>, score: (l) => (l.gpu_dedicated ? 1 : 0) },
  { label: "صفحه‌نمایش", value: (l) => `${faNumber(l.screen_inch)} اینچ ${l.screen_res}${l.touch ? " · لمسی" : ""}` },
  { label: "وزن", value: (l) => `${faNumber(l.weight_kg)} کیلو`, score: (l) => -l.weight_kg },
  { label: "گارانتی", value: (l) => `${faNumber(l.warranty_months)} ماه`, score: (l) => l.warranty_months },
];

export function CompareTable() {
  const params = useSearchParams();
  const { compare, toggleCompare, ready } = useStore();
  const [laptops, setLaptops] = useState<Laptop[] | null>(null);
  const fromUrl = params.get("items")?.split(",").filter(Boolean) ?? [];
  const slugs = fromUrl.length ? fromUrl : compare;
  const key = slugs.join(",");

  useEffect(() => {
    if (!ready) return;
    if (!key) {
      setLaptops([]);
      return;
    }
    fetch(`/api/laptops?slugs=${encodeURIComponent(key)}`).then((r) => r.json()).then((data: Laptop[]) => {
      setLaptops(key.split(",").map((s) => data.find((l) => l.slug === s)).filter(Boolean) as Laptop[]);
    });
  }, [key, ready]);

  if (!laptops) return <div className="grid h-80 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>;

  if (laptops.length === 0) {
    return (
      <div className="card mt-8 flex flex-col items-center gap-3 p-14 text-center">
        <Scale className="size-12 text-brand-300" />
        <p className="font-bold text-ink-950">هنوز لپ‌تاپی برای مقایسه انتخاب نکرده‌اید</p>
        <p className="text-sm text-slate-500">روی کارت هر لپ‌تاپ، دکمه‌ی «مقایسه» را بزنید.</p>
        <Link href="/laptops" className="btn-primary mt-2">انتخاب از لپ‌تاپ‌ها</Link>
      </div>
    );
  }

  const best = (row: Row) => {
    if (!row.score || laptops.length < 2) return null;
    const scores = laptops.map(row.score);
    const max = Math.max(...scores);
    return scores.filter((s) => s === max).length === scores.length ? null : max;
  };

  return (
    <div className="card mt-8 overflow-x-auto">
      <table className="w-full min-w-[640px] table-fixed text-sm">
        <thead>
          <tr>
            <th className="w-32 p-4" />
            {laptops.map((l) => (
              <th key={l.slug} className="p-4 align-top font-normal">
                <div className="relative rounded-2xl bg-slate-50 p-3">
                  <button type="button" onClick={() => { toggleCompare(l.slug); setLaptops(laptops.filter((x) => x.slug !== l.slug)); }}
                    className="absolute left-2 top-2 z-10 rounded-full bg-white p-1 text-slate-400 shadow hover:text-rose-600" aria-label="حذف">
                    <X className="size-4" />
                  </button>
                  <div className="aspect-[4/3] overflow-hidden rounded-xl">
                    <LaptopMedia slug={`cmp-${l.slug}`} brand={l.brand} color={l.color} images={l.images} className="w-full" imageClassName="size-full" />
                  </div>
                </div>
                <Link href={`/laptops/${l.slug}`} className="ltr mt-3 block text-center font-bold text-ink-950 hover:text-brand-600">
                  {l.brand} {l.model}
                </Link>
              </th>
            ))}
            {laptops.length < 3 && (
              <th className="p-4 align-top">
                <Link href="/laptops" className="grid aspect-[4/3] place-items-center rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-brand-300 hover:text-brand-500">
                  <span className="text-center text-xs"><Plus className="mx-auto mb-1 size-6" />افزودن</span>
                </Link>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const top = best(row);
            return (
              <tr key={row.label} className="border-t border-slate-100">
                <td className="p-4 font-medium text-slate-500">{row.label}</td>
                {laptops.map((l) => {
                  const winner = top !== null && row.score!(l) === top;
                  return (
                    <td key={l.slug} className={`p-4 text-center ${winner ? "bg-emerald-50/70 font-bold text-emerald-700" : "text-ink-950"}`}>
                      <span className="inline-flex items-center gap-1">{winner && <Crown className="size-3.5" />}{row.value(l)}</span>
                    </td>
                  );
                })}
                {laptops.length < 3 && <td />}
              </tr>
            );
          })}
          {(Object.keys(USAGE_LABELS) as UsageKey[]).map((usage) => {
            const scores = laptops.map((l) => l.scores[usage]);
            const max = Math.max(...scores);
            return (
              <tr key={usage} className="border-t border-slate-100">
                <td className="p-4 font-medium text-slate-500">{USAGE_LABELS[usage]}</td>
                {laptops.map((l) => (
                  <td key={l.slug} className="p-4">
                    <div className="mx-auto h-2 max-w-40 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${l.scores[usage] === max && laptops.length > 1 ? "bg-emerald-500" : "bg-brand-400"}`}
                        style={{ width: `${Math.max(6, l.scores[usage])}%` }} />
                    </div>
                    <div className="mt-1 text-center text-xs text-slate-500">{l.score_labels[usage]}</div>
                  </td>
                ))}
                {laptops.length < 3 && <td />}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
