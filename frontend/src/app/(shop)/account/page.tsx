import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AccountDashboard } from "@/components/account/AccountDashboard";

export const metadata: Metadata = { title: "حساب کاربری", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="grid h-80 place-items-center"><Loader2 className="size-8 animate-spin text-brand-500" /></div>}>
        <AccountDashboard />
      </Suspense>
    </div>
  );
}
