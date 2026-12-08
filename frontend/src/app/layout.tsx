import type { Metadata } from "next";
import localFont from "next/font/local";
import { SITE_URL } from "@/lib/api";
import "./globals.css";

const vazirmatn = localFont({
  src: [
    { path: "./fonts/Vazirmatn-Regular.ttf", weight: "400" },
    { path: "./fonts/Vazirmatn-Medium.ttf", weight: "500" },
    { path: "./fonts/Vazirmatn-Bold.ttf", weight: "700" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "لپ‌تاپم | خدمات لپ‌تاپ احمدی‌پور — لپ‌تاپ استوک با شناسنامه و گارانتی",
    template: "%s | لپ‌تاپم",
  },
  description:
    "خدمات لپ‌تاپ احمدی‌پور (لپ‌تاپم): خرید لپ‌تاپ استوک تست‌شده با شناسنامه‌ی کامل: درصد سلامت باتری، گزارش تست ۱۲ مرحله‌ای، گرید ظاهری و گارانتی. به همراه لوازم جانبی و ارتقای رم و SSD.",
  openGraph: { type: "website", locale: "fa_IR", siteName: "لپ‌تاپم — خدمات لپ‌تاپ احمدی‌پور" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
