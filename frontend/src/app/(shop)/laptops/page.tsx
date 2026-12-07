import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { getLaptops } from "@/lib/api";
import { faNumber } from "@/lib/format";
import { LaptopCard } from "@/components/LaptopCard";
import { CatalogFilters } from "@/components/CatalogFilters";
import { CardGridSkeleton } from "@/components/Skeletons";

export const metadata: Metadata = {
  title: "خرید لپ‌تاپ استوک",
  description: "لپ‌تاپ‌های استوک تست‌شده‌ی Dell، Lenovo، HP و Apple با گرید ظاهری، درصد سلامت باتری و گارانتی.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const laptops =
    (await getLaptops({
      brand: pick(params, "brand"),
      grade: pick(params, "grade"),
      min_ram: pick(params, "ram"),
      max_price: pick(params, "max"),
      q: pick(params, "q"),
      sort: pick(params, "sort") ?? "newest",
    })) ?? [];

  if (laptops.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-500">
          <SearchX className="size-8" />
        </span>
        <h3 className="text-lg font-bold text-ink-950">فعلاً دستگاهی با این مشخصات نداریم</h3>
        <p className="max-w-md text-sm leading-7 text-slate-500">
          موجودی ما هر روز تغییر می‌کند. فیلترها را کم‌تر کنید یا با ما تماس بگیرید تا دستگاه مناسب را برایتان پیدا کنیم.
        </p>
        <div className="flex gap-3">
          <Link href="/laptops" className="btn-secondary">حذف فیلترها</Link>
          <Link href="/contact" className="btn-primary">درخواست دستگاه</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-slate-500">{faNumber(laptops.length)} دستگاه پیدا شد</p>
      <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {laptops.map((laptop) => (
          <LaptopCard key={laptop.slug} laptop={laptop} />
        ))}
      </div>
    </>
  );
}

export default function LaptopsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-ink-950">لپ‌تاپ‌های استوک</h1>
      <p className="mt-2 text-sm text-slate-500">
        همه‌ی دستگاه‌ها تست‌شده، با شناسنامه و گارانتی. روی هر کارت بزنید تا گزارش کامل همان دستگاه را ببینید.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <CatalogFilters />
        </Suspense>
        <div>
          <Suspense fallback={<CardGridSkeleton count={6} />}>
            <Results searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
