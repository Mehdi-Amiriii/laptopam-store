"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck, Check, CheckCircle2, HardDrive, Loader2, MemoryStick, PackagePlus, ShoppingBag, X,
} from "lucide-react";
import { postJSON, type Accessory, type Laptop } from "@/lib/api";
import { whatsappLink } from "@/lib/brand";
import { WhatsAppIcon } from "./SocialIcons";
import { useStore } from "@/lib/store";
import { faNumber, toman } from "@/lib/format";
import { AccessoryIcon } from "./AccessoryIcon";

const BUNDLE_DISCOUNT = 0.05; // mirrors backend pricing.BUNDLE_DISCOUNT_RATE

interface Props {
  laptop: Laptop;
  upgrades: { ram: Accessory[]; ssd: Accessory[] };
  accessories: Accessory[];
}

function OptionRow({ selected, onClick, icon, title, price }: {
  selected: boolean; onClick: () => void; icon: React.ReactNode; title: string; price: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-right text-sm transition ${
        selected ? "border-brand-500 bg-brand-50 ring-4 ring-brand-500/10" : "border-slate-200 bg-white hover:border-brand-200"
      }`}
    >
      <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${selected ? "border-brand-500 bg-brand-500 text-white" : "border-slate-300"}`}>
        {selected && <Check className="size-3.5" />}
      </span>
      <span className="text-slate-400">{icon}</span>
      <span className="flex-1 text-slate-700">{title}</span>
      <span className="font-medium text-ink-950">{price}</span>
    </button>
  );
}

export function PurchasePanel({ laptop, upgrades, accessories }: Props) {
  const { addToCart, inCart } = useStore();
  const [ram, setRam] = useState<string | null>(null);
  const [ssd, setSsd] = useState<string | null>(null);
  const [extras, setExtras] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);

  const all = useMemo(
    () => new Map([...upgrades.ram, ...upgrades.ssd, ...accessories].map((a) => [a.slug, a])),
    [upgrades, accessories],
  );

  const accessoriesTotal = [...extras].reduce((sum, slug) => sum + (all.get(slug)?.price ?? 0), 0);
  const bundleDiscount = extras.size >= 2 ? Math.round(accessoriesTotal * BUNDLE_DISCOUNT) : 0;
  const upgradeSlugs = [ram, ssd].filter(Boolean) as string[];
  const upgradesTotal = upgradeSlugs.reduce((sum, slug) => sum + (all.get(slug)?.price ?? 0), 0);
  const total = laptop.price + upgradesTotal + accessoriesTotal - bundleDiscount;
  const available = laptop.status === "available";
  const alreadyInCart = inCart(laptop.slug);

  function toggleExtra(slug: string) {
    setExtras((current) => {
      const next = new Set(current);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function addAllToCart() {
    addToCart({
      kind: "laptop", slug: laptop.slug, upgrades: upgradeSlugs, title: `${laptop.brand} ${laptop.model}`,
      price: laptop.price, extrasPrice: upgradesTotal, image: laptop.images[0], brand: laptop.brand, color: laptop.color,
    });
    for (const slug of extras) {
      const item = all.get(slug)!;
      addToCart({
        kind: "accessory", slug, upgrades: [], title: item.name, price: item.price, extrasPrice: 0,
        image: item.image || undefined, icon: item.icon,
      });
    }
    setExtras(new Set());
  }

  return (
    <div className="mt-6 space-y-5">
      {available && (upgrades.ram.length > 0 || upgrades.ssd.length > 0) && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-ink-950">ارتقا بده (نصب رایگان قبل از ارسال)</h3>
          <div className="space-y-2">
            {upgrades.ram.map((option) => (
              <OptionRow key={option.slug} selected={ram === option.slug} onClick={() => setRam(ram === option.slug ? null : option.slug)}
                icon={<MemoryStick className="size-4" />} title={`افزودن ${option.name}`} price={`${toman(option.price)}+`} />
            ))}
            {upgrades.ssd.map((option) => (
              <OptionRow key={option.slug} selected={ssd === option.slug} onClick={() => setSsd(ssd === option.slug ? null : option.slug)}
                icon={<HardDrive className="size-4" />} title={`تعویض حافظه با ${option.name}`} price={`${toman(option.price)}+`} />
            ))}
          </div>
        </div>
      )}

      {available && accessories.length > 0 && (
        <div>
          <h3 className="mb-2 flex flex-wrap items-center gap-2 text-sm font-bold text-ink-950">
            <PackagePlus className="size-4 text-brand-500" />
            سازگار با همین لپ‌تاپ
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              ۲ مورد یا بیشتر: {faNumber(BUNDLE_DISCOUNT * 100)}٪ تخفیف
            </span>
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {accessories.slice(0, 6).map((item) => {
              const selected = extras.has(item.slug);
              return (
                <button key={item.slug} type="button" onClick={() => toggleExtra(item.slug)}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-right text-xs transition ${
                    selected ? "border-brand-500 bg-brand-50" : "border-slate-200 bg-white hover:border-brand-200"
                  }`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${selected ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-500"}`}>
                    {selected ? <Check className="size-4" /> : <AccessoryIcon name={item.icon} className="size-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-slate-700">{item.name}</span>
                    <span className="font-medium text-ink-950">{toman(item.price)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl2 bg-ink-950 p-5 text-white">
        {available ? (
          <>
            <div className="space-y-1.5 text-sm text-slate-300">
              <div className="flex justify-between"><span>لپ‌تاپ</span><span>{toman(laptop.price)}</span></div>
              {upgradesTotal > 0 && <div className="flex justify-between"><span>ارتقا</span><span>{toman(upgradesTotal)}+</span></div>}
              {accessoriesTotal > 0 && <div className="flex justify-between"><span>لوازم جانبی</span><span>{toman(accessoriesTotal)}+</span></div>}
              {bundleDiscount > 0 && <div className="flex justify-between text-emerald-300"><span>تخفیف بسته‌ای</span><span>{toman(bundleDiscount)}−</span></div>}
            </div>
            <div className="mt-3 flex items-end justify-between border-t border-white/10 pt-3">
              <span className="text-sm text-slate-300">جمع کل</span>
              <span key={total} className="animate-fade-up text-2xl font-bold">{toman(total)}</span>
            </div>
            <button type="button" onClick={addAllToCart}
              className="bg-brand-gradient mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-medium shadow-lg shadow-brand-500/30 transition hover:brightness-110">
              <ShoppingBag className="size-5" />
              {alreadyInCart ? "به‌روزرسانی سبد خرید" : "افزودن به سبد خرید"}
            </button>
            {alreadyInCart && (
              <Link href="/checkout" className="mt-2 flex items-center justify-center gap-1.5 text-sm text-emerald-300 hover:text-emerald-200">
                <CheckCircle2 className="size-4" /> در سبد شماست — ادامه‌ی خرید
              </Link>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setDialogOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 py-2.5 text-xs text-white transition hover:bg-white/10">
                <CalendarCheck className="size-4" /> رزرو و تست حضوری
              </button>
              <a href={whatsappLink(`سلام، درباره‌ی ${laptop.brand} ${laptop.model} (سریال ${laptop.serial}) سؤال دارم.`)}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2.5 text-xs text-emerald-100 transition hover:bg-emerald-500/25">
                <WhatsAppIcon className="size-4" /> سؤال در واتساپ
              </a>
            </div>
          </>
        ) : (
          <div className="py-2 text-center">
            <p className="font-bold">{laptop.status === "reserved" ? "این دستگاه فعلاً رزرو شده است" : "این دستگاه فروخته شد"}</p>
            <p className="mt-2 text-sm text-slate-400">هر لپ‌تاپ ما فقط یک عدد است. گزینه‌های هم‌قیمت را پایین همین صفحه ببینید.</p>
            <Link href="/laptops" className="bg-brand-gradient mt-4 inline-block rounded-xl px-5 py-2.5 text-sm">لپ‌تاپ‌های موجود</Link>
          </div>
        )}
      </div>

      {dialogOpen && <ReserveDialog laptop={laptop} onClose={() => setDialogOpen(false)} />}
    </div>
  );
}

function ReserveDialog({ laptop, onClose }: { laptop: Laptop; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [expires, setExpires] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("sending");
    setError("");
    try {
      const data = await postJSON<{ expires_at: string }>("/api/reservations", { slug: laptop.slug, name, phone });
      setExpires(new Date(data.expires_at).toLocaleString("fa-IR", { weekday: "long", hour: "2-digit", minute: "2-digit" }));
      setState("done");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="animate-fade-up w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-ink-950">رزرو و تست حضوری</h3>
            <p className="ltr mt-1 text-right text-sm text-slate-500">{laptop.brand} {laptop.model}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="size-5" /></button>
        </div>

        {state === "done" ? (
          <div className="mt-6 text-center">
            <CheckCircle2 className="mx-auto size-16 text-emerald-500" />
            <p className="mt-4 font-bold text-ink-950">رزرو شد! این دستگاه برای شما کنار گذاشته شد.</p>
            <p className="mt-2 text-sm leading-7 text-slate-500">
              تا <b>{expires}</b> برای تست و خرید به فروشگاه بیایید. همکاران ما برای هماهنگی با شما تماس می‌گیرند.
            </p>
            <button type="button" onClick={onClose} className="mt-6 w-full rounded-xl bg-ink-950 py-3 text-white">باشه</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            <p className="rounded-xl bg-brand-50 p-3 text-xs leading-6 text-brand-700">
              دستگاه ۲۴ ساعت به نام شما نگه داشته می‌شود. بیعانه‌ای لازم نیست؛ حضوری تست کنید و اگر پسندیدید بخرید.
            </p>
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="نام و نام خانوادگی" className="field" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="شماره موبایل (۰۹…)" className="field" />
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button type="submit" disabled={state === "sending"}
              className="bg-brand-gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-medium text-white disabled:opacity-60">
              {state === "sending" && <Loader2 className="size-4 animate-spin" />}
              ثبت رزرو
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
