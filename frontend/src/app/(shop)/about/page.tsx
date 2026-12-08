import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BadgeCheck, ClipboardCheck, Eye, HeartHandshake, Recycle, Store } from "lucide-react";

export const metadata: Metadata = {
  title: "درباره‌ی ما",
  description: "لپ‌تاپم (خدمات لپ‌تاپ احمدی‌پور) فروشگاه تخصصی لپ‌تاپ استوک است؛ هر دستگاه قبل از فروش تست و برایش شناسنامه‌ی عمومی منتشر می‌شود.",
};

const VALUES = [
  { icon: Eye, title: "شفافیت کامل", text: "برای هر دستگاه، عکس واقعی، سلامت باتری و گزارش تست را عمومی منتشر می‌کنیم؛ حتی ایرادهای جزئی ظاهری." },
  { icon: ClipboardCheck, title: "تست قبل از فروش", text: "۱۲ مرحله تست سخت‌افزاری، از کیبورد و پیکسل‌های صفحه تا دمای پردازنده زیر بار و سلامت حافظه." },
  { icon: HeartHandshake, title: "پشتیبانی واقعی", text: "گارانتی تا ۶ ماه، امکان تست حضوری قبل از خرید و مشاوره‌ی رایگان قبل و بعد از خرید." },
  { icon: Recycle, title: "خرید هوشمند", text: "لپ‌تاپ‌های بیزینسی باکیفیت را تا ۶۰٪ ارزان‌تر از نو بخرید و به محیط زیست هم کمک کنید." },
];

export default function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-ink-950 py-20 text-center text-white">
        <div className="pointer-events-none absolute -top-32 left-1/2 size-[30rem] -translate-x-1/2 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative mx-auto max-w-3xl px-4">
          <Store className="mx-auto size-12 text-brand-400" />
          <h1 className="mt-6 text-4xl font-bold">ما لپ‌تاپ استوک را قابل اعتماد می‌کنیم</h1>
          <p className="mt-5 leading-8 text-slate-300">
            {BRAND.fullName} با یک ایده‌ی ساده شروع شد: خریدار لپ‌تاپ کارکرده باید دقیقاً بداند چه می‌خرد. برای همین هر دستگاه ما
            یک «شناسنامه» دارد که قبل از خرید می‌بینید و بعد از خرید هم همراه دستگاه است.
          </p>
        </div>
      </section>
      <section className="mx-auto mt-16 grid max-w-6xl gap-5 px-4 sm:grid-cols-2 sm:px-6">
        {VALUES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card flex gap-4 p-6">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span>
            <div>
              <h2 className="text-lg font-bold text-ink-950">{title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">{text}</p>
            </div>
          </div>
        ))}
      </section>
      <section className="mx-auto mt-16 max-w-3xl px-4 text-center">
        <BadgeCheck className="mx-auto size-10 text-brand-500" />
        <p className="mt-4 leading-8 text-slate-600">
          می‌توانید هر دستگاه را آنلاین رزرو کنید و قبل از خرید، حضوری تست کنید؛ برای سایر شهرها هم با پست پیشتاز و بیمه ارسال می‌کنیم.
        </p>
        <Link href="/contact" className="btn-primary mt-6">راه‌های تماس با ما</Link>
      </section>
    </div>
  );
}
