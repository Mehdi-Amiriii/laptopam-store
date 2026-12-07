import Link from "next/link";
import type { Accessory } from "@/lib/api";
import { faNumber, toman } from "@/lib/format";
import { AccessoryMedia } from "./ProductMedia";
import { AddAccessoryButton } from "./AddToCart";

export function AccessoryCard({ item }: { item: Accessory }) {
  const discount = item.old_price > item.price ? Math.round(100 * (1 - item.price / item.old_price)) : 0;
  return (
    <div className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-brand-500/10">
      <Link href={`/accessories/${item.slug}`} className="relative block aspect-square p-4">
        <AccessoryMedia image={item.image} icon={item.icon} name={item.name} />
        {discount > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">
            {faNumber(discount)}٪
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col px-4 pb-4">
        <span className="text-[11px] text-brand-600">{item.category}</span>
        <Link href={`/accessories/${item.slug}`} className="mt-0.5 line-clamp-2 min-h-10 text-sm font-bold text-ink-950 hover:text-brand-600">
          {item.name}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            {discount > 0 && <div className="text-[11px] text-slate-400 line-through">{toman(item.old_price)}</div>}
            <div className="font-bold text-ink-950">{item.stock > 0 ? toman(item.price) : <span className="text-slate-400">ناموجود</span>}</div>
          </div>
          <AddAccessoryButton item={item} compact />
        </div>
      </div>
    </div>
  );
}
