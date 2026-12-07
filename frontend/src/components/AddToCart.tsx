"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Accessory } from "@/lib/api";
import { useStore } from "@/lib/store";
import { faNumber } from "@/lib/format";

export function AddAccessoryButton({ item, compact = false }: { item: Accessory; compact?: boolean }) {
  const { addToCart, inCart } = useStore();
  const [qty, setQty] = useState(1);
  const soldOut = item.stock < 1;
  const added = inCart(item.slug);

  function add() {
    addToCart({
      kind: "accessory", slug: item.slug, qty, upgrades: [], title: item.name, price: item.price, extrasPrice: 0,
      image: item.image || undefined, icon: item.icon,
    });
  }

  if (compact) {
    return (
      <button
        type="button"
        disabled={soldOut}
        onClick={add}
        aria-label="افزودن به سبد"
        className={`grid size-10 shrink-0 place-items-center rounded-xl transition disabled:opacity-30 ${
          added ? "bg-emerald-500 text-white" : "bg-brand-50 text-brand-600 hover:bg-brand-500 hover:text-white"
        }`}
      >
        {added ? <Check className="size-5" /> : <Plus className="size-5" />}
      </button>
    );
  }

  return (
    <div className="flex gap-3">
      <div className="flex items-center rounded-xl border border-slate-200">
        <button type="button" onClick={() => setQty(Math.min(item.stock, qty + 1))} className="grid size-12 place-items-center text-slate-500 hover:text-brand-600" disabled={soldOut}>
          <Plus className="size-4" />
        </button>
        <span className="w-8 text-center font-bold">{faNumber(qty)}</span>
        <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="grid size-12 place-items-center text-slate-500 hover:text-brand-600" disabled={soldOut}>
          <Minus className="size-4" />
        </button>
      </div>
      <button
        type="button"
        disabled={soldOut}
        onClick={add}
        className="bg-brand-gradient flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 font-medium text-white shadow-lg shadow-brand-500/30 transition hover:brightness-110 disabled:opacity-40"
      >
        <ShoppingBag className="size-5" />
        {soldOut ? "ناموجود" : "افزودن به سبد خرید"}
      </button>
    </div>
  );
}
