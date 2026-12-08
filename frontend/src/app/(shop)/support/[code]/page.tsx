import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { TicketView } from "@/components/support/TicketView";

export const metadata: Metadata = { title: "تیکت پشتیبانی", robots: { index: false } };

export default function TicketPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <div className="px-4 py-10 sm:px-6">
      <Suspense fallback={<Loader2 className="mx-auto my-20 size-8 animate-spin text-brand-500" />}>
        <TicketView params={params} />
      </Suspense>
    </div>
  );
}
