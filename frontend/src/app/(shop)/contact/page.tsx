import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Headset, Mail, MapPin, Phone } from "lucide-react";
import { BRAND, telLink, whatsappLink } from "@/lib/brand";
import { faDigits } from "@/lib/format";
import { ContactForm } from "@/components/ContactForm";
import { InstagramIcon, TelegramIcon, WhatsAppIcon } from "@/components/SocialIcons";

export const metadata: Metadata = {
  title: "تماس با ما",
  description: `راه‌های ارتباط با ${BRAND.fullName}: واتساپ، تلگرام، اینستاگرام، تلفن و تیکت پشتیبانی.`,
};

const CHANNELS = [
  { href: whatsappLink("سلام، از سایت لپ‌تاپم پیام می‌دهم."), title: "واتساپ", value: faDigits(BRAND.phone), ltr: true,
    Icon: WhatsAppIcon, tone: "bg-emerald-500" },
  { href: BRAND.telegram, title: "کانال تلگرام", value: BRAND.telegramHandle, ltr: true, Icon: TelegramIcon, tone: "bg-sky-500" },
  { href: BRAND.instagram, title: "اینستاگرام", value: BRAND.instagramHandle, ltr: true, Icon: InstagramIcon,
    tone: "bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600" },
];

export default function ContactPage() {
  const items = [
    { icon: Phone, title: "تلفن", value: <a href={telLink} className="ltr hover:text-brand-600">{faDigits(BRAND.phone)}</a> },
    { icon: Clock, title: "ساعات پاسخگویی", value: BRAND.hours },
    ...(BRAND.address ? [{ icon: MapPin, title: "آدرس", value: BRAND.address }] : []),
    ...(BRAND.email ? [{ icon: Mail, title: "ایمیل", value: <span className="ltr">{BRAND.email}</span> }] : []),
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-ink-950">تماس با ما</h1>
      <p className="mt-2 text-sm text-slate-500">
        سؤال قبل از خرید، درخواست دستگاه خاص یا پیگیری گارانتی؟ سریع‌ترین راه واتساپ است؛ معمولاً همان روز پاسخ می‌دهیم.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {CHANNELS.map(({ href, title, value, ltr, Icon, tone }) => (
          <a key={title} href={href} target="_blank" rel="noopener noreferrer"
            className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
            <span className={`grid size-12 place-items-center rounded-2xl text-white ${tone}`}><Icon className="size-6" /></span>
            <div>
              <div className="text-xs text-slate-500">{title}</div>
              <div className={`mt-0.5 font-medium text-ink-950 group-hover:text-brand-600 ${ltr ? "ltr" : ""}`}>{value}</div>
            </div>
          </a>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          {items.map(({ icon: Icon, title, value }) => (
            <div key={title} className="card flex items-center gap-4 p-5">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span>
              <div>
                <div className="text-xs text-slate-500">{title}</div>
                <div className="mt-0.5 font-medium text-ink-950">{value}</div>
              </div>
            </div>
          ))}
          <Link href="/support" className="card flex items-center gap-4 bg-gradient-to-l from-brand-50 to-white p-5 transition hover:shadow-lg">
            <span className="bg-brand-gradient grid size-12 place-items-center rounded-2xl text-white"><Headset className="size-6" /></span>
            <div>
              <div className="font-bold text-ink-950">تیکت پشتیبانی</div>
              <div className="mt-0.5 text-xs leading-6 text-slate-500">برای پیگیری سفارش، گارانتی یا مشکل فنی، با حساب کاربری تیکت ثبت کنید و پاسخ را همین‌جا ببینید.</div>
            </div>
          </Link>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
