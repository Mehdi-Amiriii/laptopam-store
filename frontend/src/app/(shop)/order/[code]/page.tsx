import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { OrderView } from "@/components/OrderView";

export const metadata: Metadata = { title: "جزئیات سفارش", robots: { index: false } };

export default function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="grid h-96 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>}>
        <OrderView params={params} />
      </Suspense>
    </div>
  );
}
