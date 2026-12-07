"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Loader2, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { faNumber } from "@/lib/format";

const BRANDS = ["Lenovo", "Dell", "HP", "Apple", "Microsoft"];
const RAMS = [8, 16, 32];
const PRICES = [35_000_000, 45_000_000, 60_000_000, 100_000_000];
const SORTS = [
  { value: "newest", label: "تازه‌ترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
  { value: "battery", label: "بهترین باتری" },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        active
          ? "border-brand-500 bg-brand-500 text-white shadow-sm shadow-brand-500/30"
          : "border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:text-brand-600"
      }`}
    >
      {children}
    </button>
  );
}

export function CatalogFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  function update(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || params.get(key) === value) params.delete(key);
    else params.set(key, value);
    startTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  // Debounced free-text search
  useEffect(() => {
    const handle = setTimeout(() => {
      if ((searchParams.get("q") ?? "") !== query) update("q", query || null);
    }, 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const current = (key: string) => searchParams.get(key);

  return (
    <aside className="card h-fit space-y-6 p-5 lg:sticky lg:top-24">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold text-ink-950">
          <SlidersHorizontal className="size-4 text-brand-500" /> فیلترها
          {pending && <Loader2 className="size-4 animate-spin text-brand-500" />}
        </span>
        <button
          type="button"
          onClick={() => {
            setQuery("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-brand-600"
        >
          <RotateCcw className="size-3.5" /> پاک کردن
        </button>
      </div>

      <label className="relative block">
        <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="مدل، پردازنده، گرافیک…"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-9 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
        />
      </label>

      <div>
        <h4 className="mb-2.5 text-sm font-medium text-slate-700">مرتب‌سازی</h4>
        <div className="flex flex-wrap gap-2">
          {SORTS.map((sort) => (
            <Chip key={sort.value} active={(current("sort") ?? "newest") === sort.value} onClick={() => update("sort", sort.value)}>
              {sort.label}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2.5 text-sm font-medium text-slate-700">برند</h4>
        <div className="flex flex-wrap gap-2">
          {BRANDS.map((brand) => (
            <Chip key={brand} active={current("brand") === brand} onClick={() => update("brand", brand)}>
              {brand}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2.5 text-sm font-medium text-slate-700">گرید ظاهری</h4>
        <div className="flex flex-wrap gap-2">
          {[["A", "در حد نو"], ["B", "خیلی تمیز"], ["C", "اقتصادی"]].map(([grade, label]) => (
            <Chip key={grade} active={current("grade") === grade} onClick={() => update("grade", grade)}>
              {grade} · {label}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2.5 text-sm font-medium text-slate-700">حداقل رم</h4>
        <div className="flex flex-wrap gap-2">
          {RAMS.map((ram) => (
            <Chip key={ram} active={current("ram") === String(ram)} onClick={() => update("ram", String(ram))}>
              {faNumber(ram)} گیگ
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2.5 text-sm font-medium text-slate-700">حداکثر قیمت</h4>
        <div className="flex flex-wrap gap-2">
          {PRICES.map((price) => (
            <Chip key={price} active={current("max") === String(price)} onClick={() => update("max", String(price))}>
              تا {faNumber(price / 1_000_000)} میلیون
            </Chip>
          ))}
        </div>
      </div>
    </aside>
  );
}
