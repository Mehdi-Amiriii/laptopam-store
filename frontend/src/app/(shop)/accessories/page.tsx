import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAccessories, getStats } from "@/lib/api";
import { faNumber } from "@/lib/format";
import { AccessoryCard } from "@/components/AccessoryCard";
import { CardGridSkeleton } from "@/components/Skeletons";

export const metadata: Metadata = {
  title: "لوازم جانبی لپ‌تاپ و ارتقا",
  description: "خرید رم و SSD لپ‌تاپ، شارژر اصلی، کیف، موس، کیبورد و هاب USB-C با گارانتی و ارسال سریع.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function CategoryChips({ searchParams }: { searchParams: SearchParams }) {
  const [params, stats] = await Promise.all([searchParams, getStats()]);
  const active = typeof params.category === "string" ? params.category : "";
  const categories = stats?.accessory_categories ?? [];
  const chip = (href: string, label: string, selected: boolean) => (
    <Link key={label} href={href} scroll={false}
      className={`rounded-full border px-4 py-2 text-sm transition ${
        selected ? "border-brand-500 bg-brand-500 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand-200"
      }`}>
      {label}
    </Link>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {chip("/accessories", "همه", !active)}
      {categories.map((c) => chip(`/accessories?category=${encodeURIComponent(c)}`, c, c === active))}
    </div>
  );
}

async function AccessoryGrid({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : undefined;
  const items = (await getAccessories({ category })) ?? [];
  return (
    <>
      <p className="mb-4 text-sm text-slate-500">{faNumber(items.length)} کالا</p>
      <div className="stagger grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => <AccessoryCard key={item.slug} item={item} />)}
      </div>
    </>
  );
}

export default function AccessoriesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-ink-950">لوازم جانبی و ارتقا</h1>
      <p className="mt-2 text-sm text-slate-500">
        رم، SSD، شارژر، کیف و موس. اگر همراه لپ‌تاپ بخرید، ۲ مورد یا بیشتر ۵٪ تخفیف بسته‌ای دارد.
      </p>
      <div className="mt-6">
        <Suspense fallback={<div className="h-10" />}>
          <CategoryChips searchParams={searchParams} />
        </Suspense>
      </div>
      <div className="mt-8">
        <Suspense fallback={<CardGridSkeleton count={8} />}>
          <AccessoryGrid searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
