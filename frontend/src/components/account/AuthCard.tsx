import Link from "next/link";
import { Store } from "lucide-react";

export function AuthCard({ title, subtitle, children, footer }: {
  title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="relative mx-auto max-w-md px-4 py-14">
        <div className="card p-8">
          <div className="mb-6 text-center">
            <Link href="/" className="bg-brand-gradient mx-auto grid size-14 place-items-center rounded-2xl text-white shadow-lg shadow-brand-500/30">
              <Store className="size-7" />
            </Link>
            <h1 className="mt-4 text-2xl font-bold text-ink-950">{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>}
          </div>
          {children}
        </div>
        {footer && <div className="mt-5 text-center text-sm text-slate-500">{footer}</div>}
      </div>
    </div>
  );
}

export function PasswordHint() {
  return <p className="mt-1 text-[11px] text-slate-400">حداقل ۸ کاراکتر، شامل حرف انگلیسی و عدد</p>;
}
