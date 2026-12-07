"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore, type CartEntry } from "@/lib/store";
import { faNumber, toman } from "@/lib/format";
import { AccessoryMedia } from "./ProductMedia";
import { LaptopArt } from "./LaptopArt";

export function CartThumb({ item }: { item: CartEntry }) {
  if (item.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.image} alt={item.title} className="size-16 shrink-0 rounded-xl object-cover" />;
  }
  if (item.kind === "laptop") {
    return (
      <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-slate-50 p-1.5">
        <LaptopArt id={`cart-${item.slug}`} brand={item.brand ?? ""} color={item.color ?? "#333"} className="w-full" />
      </span>
    );
  }
  return (
    <span className="size-16 shrink-0">
      <AccessoryMedia icon={item.icon ?? "package"} name={item.title} />
    </span>
  );
}

export function QtyStepper({ item }: { item: CartEntry }) {
  const { updateQty, removeFromCart } = useStore();
  if (item.kind === "laptop") {
    return (
      <button type="button" onClick={() => removeFromCart(item.slug)} className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700">
        <Trash2 className="size-3.5" /> حذف
      </button>
    );
  }
  return (
    <div className="flex items-center rounded-lg border border-slate-200">
      <button type="button" className="grid size-8 place-items-center text-slate-500 hover:text-brand-600" onClick={() => updateQty(item.slug, item.qty + 1)} aria-label="بیشتر">
        <Plus className="size-3.5" />
      </button>
      <span className="w-7 text-center text-sm font-medium">{faNumber(item.qty)}</span>
      <button
        type="button"
        className="grid size-8 place-items-center text-slate-500 hover:text-rose-600"
        onClick={() => (item.qty <= 1 ? removeFromCart(item.slug) : updateQty(item.slug, item.qty - 1))}
        aria-label="کمتر"
      >
        {item.qty <= 1 ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}
      </button>
    </div>
  );
}

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, cartPreviewTotal } = useStore();

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, setDrawerOpen]);

  return (
    <div className={`fixed inset-0 z-50 ${drawerOpen ? "" : "pointer-events-none"}`} aria-hidden={!drawerOpen}>
      <div
        className={`absolute inset-0 bg-ink-950/50 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className={`absolute inset-y-0 left-0 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink-950">
            <ShoppingBag className="size-5 text-brand-500" /> سبد خرید
          </h2>
          <button type="button" onClick={() => setDrawerOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-brand-50 text-brand-400">
              <ShoppingBag className="size-10" />
            </span>
            <p className="font-bold text-ink-950">سبد خرید شما خالی است</p>
            <Link href="/laptops" onClick={() => setDrawerOpen(false)} className="bg-brand-gradient rounded-xl px-5 py-2.5 text-sm text-white">
              مشاهده‌ی لپ‌تاپ‌ها
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
              {cart.map((item) => (
                <li key={item.slug} className="flex gap-3 py-4">
                  <CartThumb item={item} />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={item.kind === "laptop" ? `/laptops/${item.slug}` : `/accessories/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="line-clamp-2 text-sm font-medium text-ink-950 hover:text-brand-600"
                    >
                      {item.title}
                    </Link>
                    {item.upgrades.length > 0 && (
                      <p className="mt-0.5 text-[11px] text-brand-600">+ {faNumber(item.upgrades.length)} ارتقای انتخابی</p>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <QtyStepper item={item} />
                      <span className="text-sm font-bold text-ink-950">{toman((item.price + item.extrasPrice) * item.qty)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-slate-100 p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">جمع سبد</span>
                <span className="text-lg font-bold text-ink-950">{toman(cartPreviewTotal)}</span>
              </div>
              <p className="text-[11px] text-slate-400">هزینه‌ی ارسال و تخفیف‌ها در مرحله‌ی بعد محاسبه می‌شود.</p>
              <div className="grid grid-cols-2 gap-2">
                <Link href="/cart" onClick={() => setDrawerOpen(false)} className="rounded-xl border border-slate-200 py-3 text-center text-sm font-medium text-ink-950 hover:bg-slate-50">
                  مشاهده‌ی سبد
                </Link>
                <Link href="/checkout" onClick={() => setDrawerOpen(false)} className="bg-brand-gradient rounded-xl py-3 text-center text-sm font-medium text-white shadow-lg shadow-brand-500/30">
                  ثبت سفارش
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
