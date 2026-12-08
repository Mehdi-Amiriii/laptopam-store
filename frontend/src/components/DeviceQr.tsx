"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

export function DeviceQr({ slug, serial }: { slug: string; serial: string }) {
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  useEffect(() => setOrigin(window.location.origin), []);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <QRCodeSVG value={`${origin}/laptops/${slug}`} size={132} fgColor="#0a0f1d" marginSize={1} />
      </div>
      <p className="text-xs leading-6 text-slate-500">
        همین QR روی خود دستگاه (سریال <span className="ltr font-mono">{serial}</span>) چسبیده است؛ در فروشگاه
        اسکنش کنید تا همین صفحه باز شود.
      </p>
    </div>
  );
}
