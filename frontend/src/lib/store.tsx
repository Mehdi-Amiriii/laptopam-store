"use client";

// Client-side shop state: shopping cart and compare list, persisted in
// localStorage. Prices shown from here are only previews - the server
// re-prices everything at /api/cart/quote and at checkout.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export interface CartEntry {
  kind: "laptop" | "accessory";
  slug: string;
  qty: number;
  upgrades: string[];
  // display snapshot
  title: string;
  price: number;
  extrasPrice: number;
  image?: string;
  brand?: string;
  color?: string;
  icon?: string;
}

interface StoreValue {
  ready: boolean;
  cart: CartEntry[];
  cartCount: number;
  cartPreviewTotal: number;
  addToCart: (entry: Omit<CartEntry, "qty"> & { qty?: number }) => void;
  updateQty: (slug: string, qty: number) => void;
  removeFromCart: (slug: string) => void;
  clearCart: () => void;
  inCart: (slug: string) => boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  compare: string[];
  toggleCompare: (slug: string) => void;
  clearCompare: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);
const CART_KEY = "rt_cart_v1";
const COMPARE_KEY = "rt_compare_v1";
export const MAX_COMPARE = 3;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]"));
      setCompare(JSON.parse(localStorage.getItem(COMPARE_KEY) ?? "[]"));
    } catch {
      // corrupted storage - start fresh
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready]);

  useEffect(() => {
    if (ready) localStorage.setItem(COMPARE_KEY, JSON.stringify(compare));
  }, [compare, ready]);

  const addToCart = useCallback((entry: Omit<CartEntry, "qty"> & { qty?: number }) => {
    setCart((current) => {
      const existing = current.find((item) => item.slug === entry.slug);
      if (existing) {
        if (entry.kind === "laptop") {
          // a laptop is a single unit: replace its upgrade choices
          return current.map((item) => (item.slug === entry.slug ? { ...item, ...entry, qty: 1 } : item));
        }
        return current.map((item) =>
          item.slug === entry.slug ? { ...item, qty: Math.min(20, item.qty + (entry.qty ?? 1)) } : item,
        );
      }
      return [...current, { ...entry, qty: entry.kind === "laptop" ? 1 : entry.qty ?? 1 }];
    });
    setDrawerOpen(true);
  }, []);

  const updateQty = useCallback((slug: string, qty: number) => {
    setCart((current) =>
      current.map((item) => (item.slug === slug && item.kind === "accessory" ? { ...item, qty: Math.max(1, Math.min(20, qty)) } : item)),
    );
  }, []);

  const removeFromCart = useCallback((slug: string) => {
    setCart((current) => current.filter((item) => item.slug !== slug));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleCompare = useCallback((slug: string) => {
    setCompare((current) => {
      if (current.includes(slug)) return current.filter((s) => s !== slug);
      if (current.length >= MAX_COMPARE) return [...current.slice(1), slug];
      return [...current, slug];
    });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      cart,
      cartCount: cart.reduce((sum, item) => sum + item.qty, 0),
      cartPreviewTotal: cart.reduce((sum, item) => sum + (item.price + item.extrasPrice) * item.qty, 0),
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      inCart: (slug: string) => cart.some((item) => item.slug === slug),
      drawerOpen,
      setDrawerOpen,
      compare,
      toggleCompare,
      clearCompare: () => setCompare([]),
    }),
    [ready, cart, addToCart, updateQty, removeFromCart, clearCart, drawerOpen, compare, toggleCompare],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>");
  return value;
}

/** Items in the shape the backend expects. */
export function cartPayload(cart: CartEntry[]) {
  return cart.map((item) => ({ kind: item.kind, slug: item.slug, qty: item.qty, upgrades: item.upgrades }));
}

const LAST_ORDER_KEY = "rt_last_order";

export function rememberOrder(code: string, phone: string) {
  sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ code, phone }));
}

export function recallOrderPhone(code: string): string {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? "{}");
    return saved.code === code ? saved.phone : "";
  } catch {
    return "";
  }
}
