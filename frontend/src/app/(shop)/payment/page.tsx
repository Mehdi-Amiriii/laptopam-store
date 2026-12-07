import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { MockGateway } from "@/components/MockGateway";

export const metadata: Metadata = { title: "پرداخت", robots: { index: false } };

export default function PaymentPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <Suspense fallback={<div className="grid h-80 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>}>
        <MockGateway />
      </Suspense>
    </div>
  );
}
