import type { Metadata } from "next";
import { SupportHome } from "@/components/support/SupportHome";

export const metadata: Metadata = {
  title: "پشتیبانی و تیکت",
  description: "ثبت و پیگیری تیکت پشتیبانی، و راه‌های ارتباط با لپ‌تاپم در واتساپ، تلگرام و اینستاگرام.",
};

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <SupportHome />
    </div>
  );
}
