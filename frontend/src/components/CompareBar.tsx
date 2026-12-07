"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Check, Scale, X } from "lucide-react";
import { MAX_COMPARE, useStore } from "@/lib/store";
import { faNumber } from "@/lib/format";

export function CompareToggle({ slug, className = "" }: { slug: string; className?: string }) {
  const { compare, toggleCompare } = useStore();
  const active = compare.includes(slug);
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleCompare(slug);
      }}
      title={active ? "حذف از مقایسه" : "افزودن به مقایسه"}
      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition ${
        active ? "bg-brand-500 text-white" : "bg-white/90 text-slate-600 ring-1 ring-slate-200 hover:text-brand-600"
      } ${className}`}
    >
      {active ? <Check className="size-3.5" /> : <Scale className="size-3.5" />}
      مقایسه
    </button>
  );
}

function Bar() {
  const pathname = usePathname();
  const { compare, clearCompare, ready } = useStore();
  if (!ready || compare.length === 0 || pathname.startsWith("/compare")) return null;
  return (
    <div className="animate-fade-up fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit items-center gap-3 rounded-2xl bg-ink-950 px-4 py-3 text-sm text-white shadow-2xl">
      <Scale className="size-5 text-brand-400" />
      <span>{faNumber(compare.length)} از {faNumber(MAX_COMPARE)} لپ‌تاپ برای مقایسه</span>
      <Link href={`/compare?items=${compare.join(",")}`} className="bg-brand-gradient rounded-xl px-4 py-2 font-medium">
        مقایسه کن
      </Link>
      <button type="button" onClick={clearCompare} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10" aria-label="پاک کردن">
        <X className="size-4" />
      </button>
    </div>
  );
}

export function CompareBar() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
