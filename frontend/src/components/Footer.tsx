import Link from "next/link";
import { BadgeCheck, Clock, Mail, MapPin, Phone, Store } from "lucide-react";
import { BRAND, telLink, whatsappLink } from "@/lib/brand";
import { faDigits } from "@/lib/format";
import { InstagramIcon, TelegramIcon, WhatsAppIcon } from "./SocialIcons";

const SOCIALS = [
  { href: whatsappLink(), label: "واتساپ", Icon: WhatsAppIcon, hover: "hover:bg-emerald-500" },
  { href: BRAND.telegram, label: "کانال تلگرام", Icon: TelegramIcon, hover: "hover:bg-sky-500" },
  { href: BRAND.instagram, label: "اینستاگرام", Icon: InstagramIcon, hover: "hover:bg-pink-500" },
];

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
      ["/policies#warranty", "گارانتی فروشگاه"],
      ["/policies#shipping", "روش‌های ارسال"],
    ],
  },
  {
    title: BRAND.name,
    links: [
      ["/about", "درباره‌ی ما"],
      ["/contact", "تماس با ما"],
      ["/support", "پشتیبانی و تیکت"],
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
            <span className="leading-tight">
              <span className="block text-lg font-bold text-white">{BRAND.name}</span>
              <span className="block text-xs text-slate-400">{BRAND.fullName}</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
            هر لپ‌تاپ ما قبل از فروش ۱۲ مرحله تست می‌شود و یک شناسنامه‌ی عمومی دارد. چیزی که می‌بینید، همان چیزی است
            که تحویل می‌گیرید.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm">
            <li className="flex items-center gap-2">
              <Phone className="size-4 text-brand-400" />
              <a href={telLink} className="ltr transition hover:text-white">{faDigits(BRAND.phone)}</a>
            </li>
            <li className="flex items-center gap-2"><Clock className="size-4 text-brand-400" /> {BRAND.hours}</li>
            {BRAND.address && (
              <li className="flex items-center gap-2"><MapPin className="size-4 text-brand-400" /> {BRAND.address}</li>
            )}
            {BRAND.email && (
              <li className="flex items-center gap-2"><Mail className="size-4 text-brand-400" /> <span className="ltr">{BRAND.email}</span></li>
            )}
          </ul>
          <div className="mt-5 flex gap-2.5">
            {SOCIALS.map(({ href, label, Icon, hover }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
                className={`grid size-10 place-items-center rounded-xl bg-white/5 text-slate-300 transition hover:text-white ${hover}`}>
                <Icon className="size-5" />
              </a>
            ))}
          </div>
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
        © {BRAND.fullName} ({BRAND.name}) — تمامی حقوق محفوظ است.
      </div>
    </footer>
  );
}
