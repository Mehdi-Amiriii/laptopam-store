"use client";

import { useEffect, useState } from "react";
import { postJSON, type Quote } from "@/lib/api";
import { cartPayload, useStore } from "@/lib/store";

/** Live server-side pricing of the current cart. */
export function useQuote(shippingMethod: string, coupon: string) {
  const { cart, ready } = useStore();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const key = JSON.stringify([cartPayload(cart), shippingMethod, coupon]);

  useEffect(() => {
    if (!ready) return;
    if (cart.length === 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const handle = setTimeout(() => {
      postJSON<Quote>("/api/cart/quote", { items: cartPayload(cart), shipping_method: shippingMethod, coupon })
        .then((data) => {
          if (!cancelled) {
            setQuote(data);
            setError("");
          }
        })
        .catch((err: Error) => !cancelled && setError(err.message))
        .finally(() => !cancelled && setLoading(false));
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return { quote, loading, error };
}
