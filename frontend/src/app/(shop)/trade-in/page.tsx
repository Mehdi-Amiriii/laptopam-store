import type { Metadata } from "next";
import { TradeInForm } from "@/components/TradeInForm";

export const metadata: Metadata = { title: "فروش لپ‌تاپ کارکرده" };

export default function TradeInPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-ink-950 sm:text-4xl">لپ‌تاپ قدیمیت رو بده، نو تر ببر</h1>
        <p className="mt-3 text-sm leading-7 text-slate-500">
          قیمت تقریبی را همین الان ببین. اگر خواستی شماره بگذار تا کارشناس ما برای قیمت قطعی تماس بگیرد؛ مبلغ را
          می‌توانی موقع خرید از ری‌تک کسر کنی.
        </p>
      </div>
      <TradeInForm />
    </div>
  );
}
