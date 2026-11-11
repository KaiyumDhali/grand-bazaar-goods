import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Coupon } from "@/lib/types";

export type { Coupon };

type CouponContextValue = {
  coupon: Coupon | null;
  /** Checks the code with the server (it enforces expiry, usage limits and the minimum subtotal). */
  apply: (code: string, subtotal: number) => Promise<{ ok: boolean; message: string }>;
  remove: () => void;
  discountFor: (subtotal: number) => number;
  freeShipping: boolean;
};

const CouponContext = createContext<CouponContextValue | null>(null);
const STORAGE_KEY = "shopio.coupon.v2";

export function CouponProvider({ children }: { children: ReactNode }) {
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setCoupon(JSON.parse(raw));
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (coupon) localStorage.setItem(STORAGE_KEY, JSON.stringify(coupon));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [coupon, hydrated]);

  const apply: CouponContextValue["apply"] = async (code, subtotal) => {
    try {
      const res = await api.validateCoupon(code.trim(), subtotal);
      setCoupon(res.coupon);
      return { ok: true, message: res.message };
    } catch (e) {
      return { ok: false, message: errorMessage(e, "Could not apply that promo code") };
    }
  };

  const remove = () => setCoupon(null);

  // Display-only estimate. The server recomputes the real discount when the order is placed.
  const discountFor = (subtotal: number) => {
    if (!coupon) return 0;
    if (subtotal < coupon.minSubtotal) return 0;
    if (coupon.type === "percent") return (subtotal * coupon.value) / 100;
    if (coupon.type === "fixed") return Math.min(coupon.value, subtotal);
    return 0;
  };

  return (
    <CouponContext.Provider
      value={{ coupon, apply, remove, discountFor, freeShipping: coupon?.type === "freeship" }}
    >
      {children}
    </CouponContext.Provider>
  );
}

export function useCoupon() {
  const ctx = useContext(CouponContext);
  if (!ctx) throw new Error("useCoupon must be used within CouponProvider");
  return ctx;
}
