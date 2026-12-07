"use client";

import { ServerCrash } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-rose-50 text-rose-500">
        <ServerCrash className="size-10" />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-ink-950">مشکلی پیش آمد</h1>
      <p className="mt-3 text-sm leading-7 text-slate-500">{error.message}</p>
      <button type="button" onClick={reset} className="bg-brand-gradient mt-8 rounded-xl px-6 py-3 text-sm font-medium text-white">
        تلاش دوباره
      </button>
    </div>
  );
}
