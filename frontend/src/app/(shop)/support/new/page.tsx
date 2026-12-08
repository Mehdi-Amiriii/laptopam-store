import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { NewTicketForm } from "@/components/support/NewTicketForm";

export const metadata: Metadata = { title: "تیکت جدید", robots: { index: false } };

export default function NewTicketPage() {
  return (
    <div className="px-4 py-10 sm:px-6">
      <Suspense fallback={<Loader2 className="mx-auto my-20 size-8 animate-spin text-brand-500" />}>
        <NewTicketForm />
      </Suspense>
    </div>
  );
}
