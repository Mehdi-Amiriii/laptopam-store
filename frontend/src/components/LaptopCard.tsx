import Link from "next/link";
import { Clock, Cpu, HardDrive, MemoryStick } from "lucide-react";
import type { Laptop } from "@/lib/api";
import { daysAgoLabel, faNumber, toman } from "@/lib/format";
import { BatteryChip, GradeBadge } from "./Badges";
import { CompareToggle } from "./CompareBar";
import { LaptopMedia } from "./ProductMedia";

export function LaptopCard({ laptop }: { laptop: Laptop }) {
  const fresh = daysAgoLabel(laptop.arrived_at);
  const unavailable = laptop.status !== "available";
  const hasPhoto = laptop.images.length > 0;

  return (
    <Link
      href={`/laptops/${laptop.slug}`}
      className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-xl hover:shadow-brand-500/10"
    >
      <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100/60 ${hasPhoto ? "" : "px-6 pt-12"}`}>
        <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between">
          <GradeBadge grade={laptop.grade} />
          {laptop.saving_percent > 0 && (
            <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white">
              {faNumber(laptop.saving_percent)}٪ ارزان‌تر از نو
            </span>
          )}
        </div>
        <LaptopMedia
          slug={laptop.slug}
          brand={laptop.brand}
          color={laptop.color}
          images={laptop.images}
          className="mx-auto w-full max-w-64 transition duration-500 group-hover:-rotate-1 group-hover:scale-[1.04]"
          imageClassName="size-full transition duration-500 group-hover:scale-[1.05]"
        />
        <div className="absolute bottom-3 left-3 z-10 opacity-0 transition group-hover:opacity-100 max-lg:opacity-100">
          <CompareToggle slug={laptop.slug} />
        </div>
        {unavailable && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-white/70 backdrop-blur-[2px]">
            <span className="rounded-full bg-ink-950 px-4 py-1.5 text-sm text-white">
              {laptop.status === "reserved" ? "رزرو شده" : "فروخته شد"}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <div className="text-xs font-medium text-brand-600">{laptop.brand}</div>
          <h3 className="ltr text-right text-lg font-bold text-ink-950">{laptop.model}</h3>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
          <span className="flex items-center gap-1 truncate"><Cpu className="size-3.5 shrink-0 text-slate-400" /><span className="ltr truncate">{laptop.cpu.replace("Core ", "")}</span></span>
          <span className="flex items-center gap-1"><MemoryStick className="size-3.5 text-slate-400" />{faNumber(laptop.ram_gb)} گیگ</span>
          <span className="flex items-center gap-1"><HardDrive className="size-3.5 text-slate-400" />{faNumber(laptop.storage_gb)} گیگ</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BatteryChip health={laptop.battery_health} />
          {fresh && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-600">
              <Clock className="size-3.5" /> {fresh}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            {laptop.new_price > 0 && <div className="text-xs text-slate-400 line-through">{toman(laptop.new_price)}</div>}
            <div className="text-lg font-bold text-ink-950">{toman(laptop.price)}</div>
          </div>
          <span className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
            شناسنامه ←
          </span>
        </div>
      </div>
    </Link>
  );
}
