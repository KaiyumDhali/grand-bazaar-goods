import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Coupon = {
  code: string;
  label: string;
  type: "percent" | "fixed" | "freeship";
  value: number;
  minSubtotal: number;
};

export const COUPONS: Coupon[] = [
  { code: "SAVE10", label: "10% off your order", type: "percent", value: 10, minSubtotal: 0 },
  { code: "NEW20", label: "20% off for new shoppers", type: "percent", value: 20, minSubtotal: 100 },
  { code: "FLAT25", label: "$25 off orders over $200", type: "fixed", value: 25, minSubtotal: 200 },
  { code: "FREESHIP", label: "Free shipping on any order", type: "freeship", value: 0, minSubtotal: 0 },
];

type CouponContextValue = {
  coupon: Coupon | null;
  apply: (code: string, subtotal: number) => { ok: boolean; message: string };
  remove: () => void;
  discountFor: (subtotal: number) => number;
  freeShipping: boolean;
};

const CouponContext = createContext<CouponContextValue | null>(null);
const STORAGE_KEY = "shopio.coupon.v1";

export function CouponProvider({ children }: { children: ReactNode }) {
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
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

  const apply: CouponContextValue["apply"] = (code, subtotal) => {
    const found = COUPONS.find((c) => c.code === code.trim().toUpperCase());
    if (!found) return { ok: false, message: "Invalid promo code" };
    if (subtotal < found.minSubtotal)
      return { ok: false, message: `Requires a minimum subtotal of $${found.minSubtotal}` };
    setCoupon(found);
    return { ok: true, message: `${found.code} applied — ${found.label}` };
  };

  const remove = () => setCoupon(null);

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
