import type { Metadata } from "next";
import { Finder } from "@/components/Finder";

export const metadata: Metadata = { title: "لپ‌تاپ‌یاب" };

export default function FinderPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="relative mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-600">لپ‌تاپ‌یاب لپ‌تاپم</span>
          <h1 className="mt-4 text-3xl font-bold text-ink-950 sm:text-4xl">بگو برای چی می‌خوای، ما پیدا می‌کنیم</h1>
          <p className="mt-3 text-sm text-slate-500">۳ سؤال ساده؛ پیشنهادها از بین موجودی واقعی همین الان فروشگاه است.</p>
        </div>
        <Finder />
      </div>
    </div>
  );
}
