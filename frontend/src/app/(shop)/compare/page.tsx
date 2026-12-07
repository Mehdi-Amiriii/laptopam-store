import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { CompareTable } from "@/components/CompareTable";

export const metadata: Metadata = { title: "مقایسه‌ی لپ‌تاپ‌ها" };

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-ink-950">مقایسه‌ی لپ‌تاپ‌ها</h1>
      <p className="mt-2 text-sm text-slate-500">تا ۳ دستگاه را کنار هم ببینید؛ بهترین مقدار هر ردیف مشخص شده است.</p>
      <Suspense fallback={<div className="grid h-80 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>}>
        <CompareTable />
      </Suspense>
    </div>
  );
}
