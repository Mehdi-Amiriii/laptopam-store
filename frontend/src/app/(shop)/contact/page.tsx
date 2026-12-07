import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { SHOP_PHONE } from "@/lib/api";
import { faDigits } from "@/lib/format";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = { title: "تماس با ما", description: "شماره تماس، آدرس و ساعات کاری فروشگاه ری‌تک." };

export default function ContactPage() {
  const items = [
    { icon: Phone, title: "تلفن", value: <span className="ltr">{faDigits(SHOP_PHONE)}</span> },
    { icon: Clock, title: "ساعات کاری", value: "شنبه تا پنجشنبه، ۱۰ تا ۲۰" },
    { icon: MapPin, title: "آدرس", value: "تهران، خیابان ...، پاساژ ...، طبقه‌ی ...، واحد ..." },
    { icon: Mail, title: "ایمیل", value: <span className="ltr">info@retech.ir</span> },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-ink-950">تماس با ما</h1>
      <p className="mt-2 text-sm text-slate-500">سؤال قبل از خرید، درخواست دستگاه خاص یا پیگیری گارانتی؟ پیام بگذارید؛ معمولاً همان روز پاسخ می‌دهیم.</p>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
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
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
