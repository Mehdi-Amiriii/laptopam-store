import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "ثبت سفارش", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="grid h-96 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>}>
        <CheckoutForm />
      </Suspense>
    </div>
  );
}
