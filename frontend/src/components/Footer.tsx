import Link from "next/link";
import { BadgeCheck, Clock, Mail, MapPin, Phone, Store } from "lucide-react";
import { SHOP_PHONE } from "@/lib/api";
import { faDigits } from "@/lib/format";

const COLUMNS = [
  {
    title: "فروشگاه",
    links: [
      ["/laptops", "لپ‌تاپ‌های استوک"],
      ["/accessories", "لوازم جانبی و ارتقا"],
      ["/finder", "لپ‌تاپ‌یاب"],
      ["/compare", "مقایسه‌ی لپ‌تاپ‌ها"],
      ["/trade-in", "فروش لپ‌تاپ کارکرده"],
    ],
  },
  {
    title: "راهنمای خرید",
    links: [
      ["/track", "پیگیری سفارش"],
      ["/faq", "سؤالات متداول"],
      ["/policies#return", "شرایط تعویض و مرجوعی"],
      ["/policies#warranty", "گارانتی ری‌تک"],
      ["/policies#shipping", "روش‌های ارسال"],
    ],
  },
  {
    title: "ری‌تک",
    links: [
      ["/about", "درباره‌ی ما"],
      ["/contact", "تماس با ما"],
      ["/policies#privacy", "حریم خصوصی"],
      ["/policies#terms", "قوانین و مقررات"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-ink-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="bg-brand-gradient grid size-10 place-items-center rounded-xl text-white">
              <Store className="size-5" />
            </span>
            <span className="text-lg font-bold text-white">ری‌تک</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
            هر لپ‌تاپ ری‌تک قبل از فروش ۱۲ مرحله تست می‌شود و یک شناسنامه‌ی عمومی دارد. چیزی که می‌بینید، همان چیزی است
            که تحویل می‌گیرید.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm">
            <li className="flex items-center gap-2"><Phone className="size-4 text-brand-400" /> <span className="ltr">{faDigits(SHOP_PHONE)}</span></li>
            <li className="flex items-center gap-2"><Clock className="size-4 text-brand-400" /> شنبه تا پنجشنبه، ۱۰ تا ۲۰</li>
            <li className="flex items-center gap-2"><MapPin className="size-4 text-brand-400" /> تهران، خیابان ...، پاساژ ...</li>
            <li className="flex items-center gap-2"><Mail className="size-4 text-brand-400" /> <span className="ltr">info@retech.ir</span></li>
          </ul>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h3 className="mb-4 font-bold text-white">{column.title}</h3>
            <ul className="space-y-2.5 text-sm">
              {column.links.map(([href, label]) => (
                <li key={href}><Link className="transition hover:text-white" href={href}>{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}

        <div className="flex gap-3 lg:flex-col">
          {/* Placeholders: replace with the real eNamad / Samandehi seals once issued */}
          {["نماد اعتماد", "ساماندهی"].map((label) => (
            <div key={label} className="grid size-24 place-items-center rounded-xl border border-dashed border-slate-600 bg-white/5 text-center text-[11px] text-slate-500">
              <span><BadgeCheck className="mx-auto mb-1 size-6" />{label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-slate-500">
        © ری‌تک — تمامی حقوق محفوظ است.
      </div>
    </footer>
  );
}
