"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headset, MessageCircle, Phone, X } from "lucide-react";
import { BRAND, telLink, whatsappLink } from "@/lib/brand";
import { faDigits } from "@/lib/format";
import { TelegramIcon, WhatsAppIcon } from "./SocialIcons";

/** Floating "talk to us" button: WhatsApp, Telegram, phone and support tickets. */
// Pages with their own composer / payment flow: keep the corner free there.
const HIDDEN_ON = ["/support/", "/checkout", "/payment"];

export function ContactFab() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (HIDDEN_ON.some((prefix) => pathname.startsWith(prefix))) return null;
  const items = [
    { href: whatsappLink("سلام، از سایت لپ‌تاپم پیام می‌دهم."), label: "گفتگو در واتساپ", Icon: WhatsAppIcon,
      tone: "bg-emerald-500", external: true },
    { href: BRAND.telegram, label: "کانال تلگرام", Icon: TelegramIcon, tone: "bg-sky-500", external: true },
    { href: telLink, label: faDigits(BRAND.phone), Icon: Phone, tone: "bg-ink-900", external: true },
    { href: "/support", label: "ثبت تیکت پشتیبانی", Icon: Headset, tone: "bg-brand-600", external: false },
  ];
  return (
    <div className="fixed bottom-4 left-4 z-40 sm:bottom-5 sm:left-5 flex flex-col items-start gap-2.5 print:hidden">
      {open && (
        <div className="animate-fade-up flex flex-col items-start gap-2">
          {items.map(({ href, label, Icon, tone, external }) => {
            const className =
              "flex items-center gap-2.5 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-sm font-medium text-ink-900 shadow-lg ring-1 ring-slate-200 transition hover:-translate-y-0.5";
            const inner = (
              <>
                <span className={`grid size-8 place-items-center rounded-full text-white ${tone}`}><Icon className="size-4" /></span>
                <span className={label.match(/[0-9۰-۹]{6}/) ? "ltr" : ""}>{label}</span>
              </>
            );
            return external ? (
              <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer"
                className={className} onClick={() => setOpen(false)}>{inner}</a>
            ) : (
              <Link key={label} href={href} className={className} onClick={() => setOpen(false)}>{inner}</Link>
            );
          })}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "بستن" : "ارتباط با ما"}
        aria-expanded={open}
        className="grid size-12 place-items-center rounded-full bg-emerald-500 sm:size-14 text-white shadow-xl shadow-emerald-500/30 transition hover:scale-105"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
