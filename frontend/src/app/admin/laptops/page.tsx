"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EyeOff, ImageOff, Plus, Search, Star } from "lucide-react";
import type { Laptop } from "@/lib/api";
import { adminFetch } from "@/lib/admin";
import { faNumber, toman } from "@/lib/format";
import { BatteryChip, GradeBadge } from "@/components/Badges";
import { Loading, PageTitle } from "@/components/admin/ui";

const STATUS: Record<string, [string, string]> = {
  available: ["موجود", "bg-emerald-50 text-emerald-700"],
  reserved: ["رزرو", "bg-violet-50 text-violet-700"],
  sold: ["فروخته‌شده", "bg-slate-100 text-slate-500"],
};

export default function AdminLaptopsPage() {
  const [laptops, setLaptops] = useState<Laptop[] | null>(null);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const handle = setTimeout(() => {
      const query = new URLSearchParams();
      if (status) query.set("status", status);
      if (q.trim()) query.set("q", q.trim());
      adminFetch<Laptop[]>(`/laptops?${query}`).then(setLaptops).catch(() => {});
    }, 200);
    return () => clearTimeout(handle);
  }, [status, q]);

  return (
    <>
      <PageTitle
        title="لپ‌تاپ‌ها"
        subtitle="هر ردیف یک دستگاه با شماره سریال و شناسنامه‌ی خودش است"
        actions={<Link href="/admin/laptops/new" className="btn-primary"><Plus className="size-4" /> افزودن لپ‌تاپ</Link>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[["", "همه"], ["available", "موجود"], ["reserved", "رزرو"], ["sold", "فروخته‌شده"]].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setStatus(key)}
            className={`rounded-full px-3.5 py-1.5 text-sm ${status === key ? "bg-ink-950 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {label}
          </button>
        ))}
        <label className="relative mr-auto">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="برند، مدل یا سریال" className="field w-64 py-2 pr-9" />
        </label>
      </div>

      {!laptops ? <Loading /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-right text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">دستگاه</th>
                <th className="px-4 py-3 font-medium">سریال</th>
                <th className="px-4 py-3 font-medium">وضعیت ظاهری</th>
                <th className="px-4 py-3 font-medium">قیمت</th>
                <th className="px-4 py-3 font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {laptops.map((l) => (
                <tr key={l.id} className="transition hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/laptops/${l.id}`} className="flex items-center gap-3">
                      {l.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.images[0]} alt="" className="size-12 rounded-lg object-cover" />
                      ) : (
                        <span className="grid size-12 place-items-center rounded-lg bg-slate-100 text-slate-400" title="بدون عکس"><ImageOff className="size-5" /></span>
                      )}
                      <span>
                        <span className="ltr block font-medium text-ink-950 hover:text-brand-600">{l.brand} {l.model}</span>
                        <span className="ltr block text-xs text-slate-500">{l.cpu} · {l.ram_gb}GB · {l.storage_gb}GB</span>
                      </span>
                      {l.featured && <Star className="size-4 fill-amber-400 text-amber-400" />}
                      {!l.published && <EyeOff className="size-4 text-slate-400" />}
                    </Link>
                  </td>
                  <td className="ltr px-4 py-3 text-right font-mono text-xs text-slate-500">{l.serial}</td>
                  <td className="px-4 py-3"><div className="flex gap-1.5"><GradeBadge grade={l.grade} /><BatteryChip health={l.battery_health} /></div></td>
                  <td className="px-4 py-3 font-medium">{toman(l.price)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS[l.status][1]}`}>{STATUS[l.status][0]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {laptops.length === 0 && <p className="p-8 text-center text-sm text-slate-500">موردی یافت نشد.</p>}
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">{faNumber(laptops.length)} دستگاه</p>
        </div>
      )}
    </>
  );
}
