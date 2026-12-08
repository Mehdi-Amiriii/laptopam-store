import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft, BatteryFull, CalendarCheck, CheckCircle2, QrCode, Repeat, ShieldCheck, Sparkles, Store, Truck,
} from "lucide-react";
import { getAccessories, getLaptops, getStats } from "@/lib/api";
import { faNumber, tomanShort } from "@/lib/format";
import { LaptopArt } from "@/components/LaptopArt";
import { LaptopCard } from "@/components/LaptopCard";
import { AccessoryCard } from "@/components/AccessoryCard";
import { CardGridSkeleton } from "@/components/Skeletons";

const TRUST = [
  { icon: CheckCircle2, title: "تست ۱۲ مرحله‌ای", text: "کیبورد، صفحه، باتری، دما و حافظه؛ همه ثبت‌شده در شناسنامه" },
  { icon: Truck, title: "ارسال سریع و بیمه‌شده", text: "پیک همان روز درون‌شهری، پست پیشتاز با کد رهگیری به سراسر کشور" },
  { icon: ShieldCheck, title: "گارانتی تا ۶ ماه", text: "استعلام گارانتی با شماره سریال دستگاه" },
  { icon: CalendarCheck, title: "رزرو و تست حضوری", text: "۲۴ ساعت برای شما نگه می‌داریم تا بیایید ببینید" },
];

const GRADES = [
  { grade: "A", title: "در حد نو", text: "بدون خط و خش قابل مشاهده. مناسب کسی که حس خرید نو می‌خواهد.", color: "from-emerald-500 to-emerald-600" },
  { grade: "B", title: "خیلی تمیز", text: "خط و خش‌های ریز و سطحی روی بدنه؛ صفحه‌نمایش سالم. بهترین تعادل قیمت و ظاهر.", color: "from-blue-500 to-brand-500" },
  { grade: "C", title: "اقتصادی", text: "آثار استفاده‌ی واضح روی بدنه، اما عملکرد کاملاً سالم. ارزان‌ترین انتخاب.", color: "from-amber-500 to-orange-500" },
];

async function HeroStats() {
  const stats = await getStats();
  if (!stats) return null;
  const items = [
    { value: faNumber(stats.laptops_available), label: "لپ‌تاپ آماده‌ی تحویل" },
    { value: tomanShort(stats.min_price), label: "شروع قیمت (تومان)" },
    { value: `${faNumber(stats.avg_battery)}٪`, label: "میانگین سلامت باتری" },
  ];
  return (
    <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
          <dt className="text-[11px] text-slate-400">{item.label}</dt>
          <dd className="mt-1 text-xl font-bold text-white">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function PopularAccessories() {
  const items = ((await getAccessories()) ?? []).filter((a) => a.stock > 0).slice(0, 8);
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {items.map((item) => <AccessoryCard key={item.slug} item={item} />)}
    </div>
  );
}

async function NewArrivals() {
  const laptops = (await getLaptops({ sort: "newest", limit: "8" })) ?? [];
  return (
    <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {laptops.map((laptop) => (
        <LaptopCard key={laptop.slug} laptop={laptop} />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-ink-950">
        <div className="pointer-events-none absolute -top-40 right-1/4 size-[36rem] rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-52 -left-20 size-[30rem] rounded-full bg-sky-brand/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
              <Store className="size-3.5 text-brand-400" />
              فروشگاه لپ‌تاپ استوک و لوازم جانبی
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-[1.35] text-white sm:text-5xl">
              لپ‌تاپ استوک،
              <br />
              این بار <span className="text-gradient">با شناسنامه</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
              برای هر دستگاه یک صفحه‌ی اختصاصی داریم: عکس و ویدیوی واقعی همان دستگاه، درصد دقیق سلامت باتری، گزارش
              تست ۱۲ مرحله‌ای و گرید ظاهری. بدون حدس و گمان بخرید.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/finder"
                className="bg-brand-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3.5 font-medium text-white shadow-lg shadow-brand-500/30 transition hover:shadow-brand-500/50"
              >
                <Sparkles className="size-5" />
                لپ‌تاپ مناسبم رو پیدا کن
              </Link>
              <Link
                href="/laptops"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 font-medium text-white transition hover:bg-white/10"
              >
                همه‌ی لپ‌تاپ‌ها
                <ArrowLeft className="size-4" />
              </Link>
            </div>
            <Suspense fallback={<div className="mt-10 h-[74px] max-w-lg animate-pulse rounded-2xl bg-white/5" />}>
              <HeroStats />
            </Suspense>
          </div>

          {/* Floating laptop + passport preview */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="animate-float">
              <LaptopArt id="hero" brand="Lenovo" model="ThinkPad X1 Carbon" color="#1e1f22" className="w-full drop-shadow-2xl" />
            </div>
            <div className="absolute -bottom-6 -right-2 w-60 rounded-2xl border border-white/10 bg-white/95 p-4 shadow-2xl backdrop-blur sm:-right-8">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink-950">شناسنامه‌ی دستگاه</span>
                <QrCode className="size-5 text-slate-400" />
              </div>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-500"><BatteryFull className="size-4 text-emerald-600" />سلامت باتری</span>
                  <span className="font-bold text-emerald-600">۹۴٪</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-500"><CheckCircle2 className="size-4 text-brand-500" />تست‌ها</span>
                  <span className="font-bold text-ink-950">۱۲ از ۱۲</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">گرید ظاهری</span>
                  <span className="rounded-full bg-emerald-500 px-2 py-0.5 font-bold text-white">A</span>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 left-0 rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 text-xs text-white backdrop-blur sm:-left-6">
              تا <b className="text-emerald-300">۶۰٪</b> ارزان‌تر از نو
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Trust strip ---------- */}
      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 sm:px-6">
        <div className="card grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="size-5" />
              </span>
              <div>
                <h3 className="font-bold text-ink-950">{title}</h3>
                <p className="mt-1 text-xs leading-6 text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- New arrivals ---------- */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink-950 sm:text-3xl">تازه رسیده‌ها</h2>
            <p className="mt-2 text-sm text-slate-500">هر دستگاه فقط یک عدد است؛ وقتی فروخته شد، از سایت حذف می‌شود.</p>
          </div>
          <Link href="/laptops" className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
            مشاهده‌ی همه <ArrowLeft className="size-4" />
          </Link>
        </div>
        <Suspense fallback={<CardGridSkeleton count={8} />}>
          <NewArrivals />
        </Suspense>
      </section>

      {/* ---------- Accessories ---------- */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink-950 sm:text-3xl">لوازم جانبی و ارتقا</h2>
            <p className="mt-2 text-sm text-slate-500">رم، SSD، شارژر اصلی و هرچه لپ‌تاپتان لازم دارد.</p>
          </div>
          <Link href="/accessories" className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
            همه‌ی لوازم <ArrowLeft className="size-4" />
          </Link>
        </div>
        <Suspense fallback={<CardGridSkeleton count={4} />}>
          <PopularAccessories />
        </Suspense>
      </section>

      {/* ---------- Grades ---------- */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-ink-950 sm:text-3xl">گرید ظاهری یعنی چه؟</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-500">
            همه‌ی دستگاه‌ها از نظر عملکرد کاملاً سالم‌اند. گرید فقط وضعیت ظاهری بدنه را نشان می‌دهد تا دقیقاً بدانید چه
            چیزی تحویل می‌گیرید.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {GRADES.map((item) => (
            <div key={item.grade} className="card group relative overflow-hidden p-7">
              <div className={`absolute -left-10 -top-10 size-36 rounded-full bg-gradient-to-br ${item.color} opacity-10 transition group-hover:scale-125 group-hover:opacity-20`} />
              <span className={`grid size-14 place-items-center rounded-2xl bg-gradient-to-br ${item.color} text-2xl font-bold text-white shadow-lg`}>
                {item.grade}
              </span>
              <h3 className="mt-5 text-xl font-bold text-ink-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-500">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- CTAs ---------- */}
      <section className="mx-auto mt-24 grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-2">
        <Link href="/finder" className="group relative overflow-hidden rounded-3xl bg-ink-950 p-8 text-white sm:p-10">
          <div className="absolute -left-16 -top-16 size-64 rounded-full bg-brand-500/30 blur-3xl transition group-hover:bg-brand-500/50" />
          <Sparkles className="relative size-10 text-brand-400" />
          <h3 className="relative mt-5 text-2xl font-bold">نمی‌دونی کدوم رو بخری؟</h3>
          <p className="relative mt-3 max-w-md text-sm leading-7 text-slate-300">
            به ۳ سؤال ساده جواب بده؛ لپ‌تاپ‌یاب از بین موجودی واقعی، مناسب‌ترین گزینه‌ها را با دلیل پیشنهاد می‌دهد.
          </p>
          <span className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-medium text-ink-950">
            شروع لپ‌تاپ‌یاب <ArrowLeft className="size-4 transition group-hover:-translate-x-1" />
          </span>
        </Link>
        <Link href="/trade-in" className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-sky-brand p-8 text-white sm:p-10">
          <div className="absolute -bottom-20 -left-10 size-72 rounded-full bg-white/10 transition group-hover:scale-110" />
          <Repeat className="relative size-10" />
          <h3 className="relative mt-5 text-2xl font-bold">لپ‌تاپ قدیمیت رو بده، نو تر ببر</h3>
          <p className="relative mt-3 max-w-md text-sm leading-7 text-white/85">
            در کمتر از یک دقیقه قیمت تقریبی لپ‌تاپ فعلی‌ات را ببین و موقع خرید از لپ‌تاپم، به‌عنوان بخشی از مبلغ حساب کن.
          </p>
          <span className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-ink-950 px-5 py-3 text-sm font-medium">
            تخمین قیمت فوری <ArrowLeft className="size-4 transition group-hover:-translate-x-1" />
          </span>
        </Link>
      </section>
    </>
  );
}
