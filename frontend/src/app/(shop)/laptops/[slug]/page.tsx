import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AlertTriangle, BatteryCharging, CheckCircle2, ChevronLeft, ClipboardCheck, Cpu, FileText, Fingerprint,
  Gauge, PlayCircle, ShieldCheck, Sparkles, XCircle,
} from "lucide-react";
import { SITE_URL, getLaptop, type Laptop } from "@/lib/api";
import { GRADE_INFO, faNumber, toman } from "@/lib/format";
import { BatteryGauge } from "@/components/Badges";
import { CompareToggle } from "@/components/CompareBar";
import { LaptopCard } from "@/components/LaptopCard";
import { LaptopGallery } from "@/components/LaptopGallery";
import { PurchasePanel } from "@/components/PurchasePanel";
import { ScoreBars } from "@/components/ScoreBars";
import { DeviceQr } from "@/components/DeviceQr";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getLaptop(slug);
  if (!detail) return { title: "لپ‌تاپ پیدا نشد" };
  const { laptop } = detail;
  const title = `${laptop.brand} ${laptop.model} استوک — ${laptop.cpu}، رم ${laptop.ram_gb} گیگ`;
  const description = `خرید ${laptop.brand} ${laptop.model} استوک با گرید ${laptop.grade}، سلامت باتری ${laptop.battery_health}٪، گزارش تست ۱۲ مرحله‌ای و ${laptop.warranty_months} ماه گارانتی. قیمت: ${toman(laptop.price)}`;
  return {
    title,
    description,
    alternates: { canonical: `/laptops/${laptop.slug}` },
    openGraph: { title, description, images: laptop.images.slice(0, 1) },
  };
}

function ProductJsonLd({ laptop }: { laptop: Laptop }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${laptop.brand} ${laptop.model}`,
    sku: laptop.serial,
    brand: { "@type": "Brand", name: laptop.brand },
    image: laptop.images.map((src) => `${SITE_URL}${src}`),
    description: laptop.description || laptop.grade_notes,
    itemCondition: "https://schema.org/RefurbishedCondition",
    offers: {
      "@type": "Offer",
      priceCurrency: "IRR",
      price: laptop.price * 10,
      availability: laptop.status === "available" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      url: `${SITE_URL}/laptops/${laptop.slug}`,
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

function SpecsTable({ laptop }: { laptop: Laptop }) {
  const rows: [string, React.ReactNode][] = [
    ["پردازنده", <span key="c" className="ltr">{laptop.cpu} ({faNumber(laptop.cpu_cores)} هسته)</span>],
    ["رم", `${faNumber(laptop.ram_gb)} گیگابایت (قابل ارتقا تا ${faNumber(laptop.ram_max_gb)})`],
    ["حافظه", <span key="s">{faNumber(laptop.storage_gb)} گیگابایت <span className="ltr">{laptop.storage_type}</span></span>],
    ["گرافیک", <span key="g" className="ltr">{laptop.gpu}{laptop.gpu_dedicated ? " (مجزا)" : ""}</span>],
    ["صفحه‌نمایش", `${faNumber(laptop.screen_inch)} اینچ ${laptop.screen_res}${laptop.touch ? " · لمسی" : ""}`],
    ["کیبورد", laptop.backlit ? "نوردار" : "معمولی"],
    ["وزن", `${faNumber(laptop.weight_kg)} کیلوگرم`],
    ["گارانتی", `${faNumber(laptop.warranty_months)} ماه گارانتی فروشگاه`],
  ];
  return (
    <dl className="divide-y divide-slate-100">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[120px_1fr] gap-4 py-3 text-sm">
          <dt className="text-slate-500">{label}</dt>
          <dd className="font-medium text-ink-950">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function TestReport({ laptop }: { laptop: Laptop }) {
  const passed = laptop.test_report.filter((check) => check.status !== "fail").length;
  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <div className="text-3xl font-bold text-ink-950">
          {faNumber(passed)}<span className="text-lg text-slate-400">/{faNumber(laptop.test_report.length)}</span>
        </div>
        <p className="text-xs leading-6 text-slate-500">تست بدون ایراد. موارد زرد صرفاً توضیح ظاهری یا جزئی دارند.</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {laptop.test_report.map((check) => (
          <li key={check.name} className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
            {check.status === "ok" && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />}
            {check.status === "warn" && <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />}
            {check.status === "fail" && <XCircle className="mt-0.5 size-4 shrink-0 text-rose-500" />}
            <span>
              <span className="text-slate-700">{check.name}</span>
              {check.note && <span className="block text-xs text-amber-700">{check.note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Section({ icon: Icon, title, children, className = "" }: {
  icon: typeof Cpu; title: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`card p-6 ${className}`}>
      <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-ink-950">
        <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <Icon className="size-5" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

async function Passport({ params }: { params: Params }) {
  const { slug } = await params;
  const detail = await getLaptop(slug);
  if (!detail) notFound();
  const { laptop, upgrades, accessories, similar } = detail;
  const gradeInfo = GRADE_INFO[laptop.grade];

  return (
    <>
      <nav className="flex items-center gap-1 text-sm text-slate-500">
        <Link href="/laptops" className="hover:text-brand-600">لپ‌تاپ‌ها</Link>
        <ChevronLeft className="size-4" />
        <span>{laptop.brand}</span>
        <ChevronLeft className="size-4" />
        <span className="ltr text-ink-950">{laptop.model}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        {/* ---------- Gallery ---------- */}
        <div className="space-y-4">
          <LaptopGallery laptop={laptop} />
          <div className="flex items-center gap-3 rounded-xl2 border border-dashed border-brand-200 bg-brand-50/60 p-4 text-sm text-brand-700">
            <PlayCircle className="size-8 shrink-0" />
            <span>ویدیوی روشن شدن و تست همین دستگاه (سریال <span className="ltr font-mono">{laptop.serial}</span>) را می‌توانید حضوری یا با تماس درخواست کنید.</span>
          </div>
        </div>

        {/* ---------- Buy box ---------- */}
        <div>
          <ProductJsonLd laptop={laptop} />
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-brand-600">{laptop.brand}</div>
            <CompareToggle slug={laptop.slug} />
          </div>
          <h1 className="ltr mt-1 text-right text-3xl font-bold text-ink-950">{laptop.model}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1"><Fingerprint className="size-4" /> سریال: <span className="ltr font-mono">{laptop.serial}</span></span>
            <span className="flex items-center gap-1"><Cpu className="size-4" /><span className="ltr">{laptop.cpu}</span></span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl2 bg-emerald-50 p-3 text-center">
              <BatteryCharging className="mx-auto size-5 text-emerald-600" />
              <div className="mt-1 text-lg font-bold text-emerald-700">{faNumber(laptop.battery_health)}٪</div>
              <div className="text-[11px] text-emerald-700/80">سلامت باتری</div>
            </div>
            <div className="rounded-xl2 bg-brand-50 p-3 text-center">
              <ClipboardCheck className="mx-auto size-5 text-brand-600" />
              <div className="mt-1 text-lg font-bold text-brand-700">
                {faNumber(laptop.test_report.filter((c) => c.status !== "fail").length)} تست
              </div>
              <div className="text-[11px] text-brand-700/80">قبول شده</div>
            </div>
            <div className="rounded-xl2 bg-sky-50 p-3 text-center">
              <ShieldCheck className="mx-auto size-5 text-sky-600" />
              <div className="mt-1 text-lg font-bold text-sky-700">{faNumber(laptop.warranty_months)} ماه</div>
              <div className="text-[11px] text-sky-700/80">گارانتی</div>
            </div>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <div className="text-3xl font-bold text-ink-950">{toman(laptop.price)}</div>
            {laptop.saving_percent > 0 && (
              <span className="mb-1 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white">
                {faNumber(laptop.saving_percent)}٪ ارزان‌تر از نو
              </span>
            )}
          </div>
          {laptop.new_price > 0 && (
            <p className="mt-1 text-sm text-slate-400">قیمت تقریبی معادل نو: {toman(laptop.new_price)}</p>
          )}

          <PurchasePanel laptop={laptop} upgrades={upgrades} accessories={accessories} />
        </div>
      </div>

      {/* ---------- Passport details ---------- */}
      <div className="mt-14 flex items-center gap-3">
        <Sparkles className="size-6 text-brand-500" />
        <h2 className="text-2xl font-bold text-ink-950">شناسنامه‌ی این دستگاه</h2>
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Section icon={BatteryCharging} title="سلامت باتری">
          <div className="flex flex-col items-center gap-4">
            <BatteryGauge health={laptop.battery_health} cycles={laptop.battery_cycles} />
            <p className="text-center text-xs leading-6 text-slate-500">
              ظرفیت فعلی نسبت به ظرفیت کارخانه. بالای ۸۰٪ یعنی باتری سالم و بدون نیاز به تعویض است.
            </p>
          </div>
        </Section>

        <Section icon={ClipboardCheck} title="گزارش تست ۱۲ مرحله‌ای" className="lg:col-span-2">
          <TestReport laptop={laptop} />
        </Section>

        <Section icon={Gauge} title="به چه کاری می‌آید؟" className="lg:col-span-2">
          <ScoreBars scores={laptop.scores} labels={laptop.score_labels} />
        </Section>

        <Section icon={Sparkles} title="وضعیت ظاهری">
          <div className="flex items-center gap-3">
            <span className={`grid size-14 place-items-center rounded-2xl text-2xl font-bold text-white ${gradeInfo.color}`}>
              {laptop.grade}
            </span>
            <div>
              <div className={`font-bold ${gradeInfo.text}`}>{gradeInfo.label}</div>
              <div className="text-xs text-slate-500">گرید ظاهری فروشگاه</div>
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-slate-600">{laptop.grade_notes}</p>
        </Section>

        <Section icon={Cpu} title="مشخصات فنی" className="lg:col-span-2">
          <SpecsTable laptop={laptop} />
          {laptop.description && (
            <div className="mt-5 flex gap-3 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">
              <FileText className="mt-1 size-4 shrink-0 text-brand-500" />
              {laptop.description}
            </div>
          )}
        </Section>

        <Section icon={Fingerprint} title="QR شناسنامه">
          <DeviceQr slug={laptop.slug} serial={laptop.serial} />
        </Section>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold text-ink-950">گزینه‌های هم‌قیمت</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((item) => <LaptopCard key={item.slug} laptop={item} />)}
          </div>
        </section>
      )}
    </>
  );
}

function PassportSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="card h-[420px] animate-pulse bg-slate-100" />
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200/70" />
        <div className="h-24 animate-pulse rounded-xl2 bg-slate-200/70" />
        <div className="h-64 animate-pulse rounded-xl2 bg-slate-200/70" />
      </div>
    </div>
  );
}

export default function LaptopPassportPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<PassportSkeleton />}>
        <Passport params={params} />
      </Suspense>
    </div>
  );
}
