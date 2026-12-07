import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { searchAll } from "@/lib/api";
import { faNumber } from "@/lib/format";
import { AccessoryCard } from "@/components/AccessoryCard";
import { LaptopCard } from "@/components/LaptopCard";
import { CardGridSkeleton } from "@/components/Skeletons";

export const metadata: Metadata = { title: "جستجو", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (typeof params.q === "string" ? params.q : "").trim();
  if (!q) return <p className="text-slate-500">عبارتی برای جستجو وارد نشده است.</p>;
  const results = (await searchAll(q)) ?? { laptops: [], accessories: [] };
  const total = results.laptops.length + results.accessories.length;

  return (
    <>
      <h1 className="text-2xl font-bold text-ink-950">
        نتایج «{q}» <span className="text-base font-normal text-slate-400">({faNumber(total)} مورد)</span>
      </h1>
      {total === 0 && (
        <div className="card mt-8 flex flex-col items-center gap-3 p-12 text-center">
          <SearchX className="size-12 text-brand-300" />
          <p className="font-bold text-ink-950">چیزی پیدا نشد</p>
          <p className="text-sm text-slate-500">املای کلمه را بررسی کنید یا از لپ‌تاپ‌یاب کمک بگیرید.</p>
          <Link href="/finder" className="btn-primary mt-2">لپ‌تاپ‌یاب</Link>
        </div>
      )}
      {results.laptops.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-lg font-bold text-ink-950">لپ‌تاپ‌ها</h2>
          <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {results.laptops.map((l) => <LaptopCard key={l.slug} laptop={l} />)}
          </div>
        </section>
      )}
      {results.accessories.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold text-ink-950">لوازم جانبی</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {results.accessories.map((a) => <AccessoryCard key={a.slug} item={a} />)}
          </div>
        </section>
      )}
    </>
  );
}

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Suspense fallback={<CardGridSkeleton count={4} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
