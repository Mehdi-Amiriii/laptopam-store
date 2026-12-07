import Link from "next/link";
import { LaptopMinimal } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-brand-50 text-brand-500">
        <LaptopMinimal className="size-10" />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-ink-950">این صفحه پیدا نشد</h1>
      <p className="mt-3 text-sm leading-7 text-slate-500">
        شاید این دستگاه فروخته شده باشد. هر لپ‌تاپ ری‌تک فقط یک عدد است.
      </p>
      <Link href="/laptops" className="bg-brand-gradient mt-8 rounded-xl px-6 py-3 text-sm font-medium text-white">
        مشاهده‌ی لپ‌تاپ‌های موجود
      </Link>
    </div>
  );
}
