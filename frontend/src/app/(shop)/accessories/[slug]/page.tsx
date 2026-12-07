import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, BadgeCheck, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { SITE_URL, getAccessory } from "@/lib/api";
import { faNumber, toman } from "@/lib/format";
import { AccessoryCard } from "@/components/AccessoryCard";
import { AccessoryMedia } from "@/components/ProductMedia";
import { AddAccessoryButton } from "@/components/AddToCart";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getAccessory(slug);
  if (!data) return { title: "کالا پیدا نشد" };
  return {
    title: `خرید ${data.accessory.name}`,
    description: `${data.accessory.name} با قیمت ${toman(data.accessory.price)}. ${data.accessory.description}`,
    alternates: { canonical: `/accessories/${slug}` },
  };
}

async function Detail({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await getAccessory(slug);
  if (!data) notFound();
  const { accessory: item, related } = data;
  const discount = item.old_price > item.price ? Math.round(100 * (1 - item.price / item.old_price)) : 0;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name,
    description: item.description,
    image: item.image ? [`${SITE_URL}${item.image}`] : undefined,
    offers: {
      "@type": "Offer", priceCurrency: "IRR", price: item.price * 10,
      availability: item.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="flex items-center gap-1 text-sm text-slate-500">
        <Link href="/accessories" className="hover:text-brand-600">لوازم جانبی</Link>
        <ChevronLeft className="size-4" />
        <Link href={`/accessories?category=${encodeURIComponent(item.category)}`} className="hover:text-brand-600">{item.category}</Link>
      </nav>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="card aspect-square p-6"><AccessoryMedia image={item.image} icon={item.icon} name={item.name} size="lg" /></div>
        <div>
          <span className="text-sm text-brand-600">{item.category}</span>
          <h1 className="mt-1 text-3xl font-bold leading-snug text-ink-950">{item.name}</h1>
          <p className="mt-4 leading-8 text-slate-600">{item.description}</p>
          <p className="mt-3 text-sm text-slate-500">
            سازگاری: {item.compatible.includes("*") ? "همه‌ی لپ‌تاپ‌ها" : item.compatible.join("، ")}
          </p>
          <div className="mt-6 flex items-end gap-3">
            <span className="text-3xl font-bold text-ink-950">{toman(item.price)}</span>
            {discount > 0 && (
              <>
                <span className="mb-1 text-slate-400 line-through">{toman(item.old_price)}</span>
                <span className="mb-1 rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{faNumber(discount)}٪</span>
              </>
            )}
          </div>
          <p className={`mt-2 flex items-center gap-1.5 text-sm ${item.stock > 5 ? "text-emerald-600" : item.stock > 0 ? "text-amber-600" : "text-rose-600"}`}>
            <PackageCheck className="size-4" />
            {item.stock > 5 ? "موجود در انبار" : item.stock > 0 ? `فقط ${faNumber(item.stock)} عدد باقی مانده` : "ناموجود"}
          </p>
          <div className="mt-6"><AddAccessoryButton item={item} /></div>
          <ul className="mt-8 grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="size-5 text-brand-500" /> ارسال سریع</li>
            <li className="flex items-center gap-2"><BadgeCheck className="size-5 text-brand-500" /> ۶ ماه گارانتی</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-5 text-brand-500" /> اصالت کالا</li>
          </ul>
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold text-ink-950">شاید این‌ها را هم لازم داشته باشید</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((r) => <AccessoryCard key={r.slug} item={r} />)}
          </div>
        </section>
      )}
    </>
  );
}

export default function AccessoryPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="grid gap-10 md:grid-cols-2"><div className="card aspect-square animate-pulse" /><div className="h-80 animate-pulse rounded-xl2 bg-slate-200/60" /></div>}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}
