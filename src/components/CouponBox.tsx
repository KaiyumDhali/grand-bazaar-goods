import { useState } from "react";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";
import { COUPONS, useCoupon } from "@/context/CouponContext";

export function CouponBox({ subtotal }: { subtotal: number }) {
  const { coupon, apply, remove } = useCoupon();
  const [code, setCode] = useState("");

  return (
    <div className="mt-3 rounded-md border border-dashed border-border p-3">
      <div className="mb-2 flex items-center gap-1 text-xs font-bold text-foreground">
        <Tag className="h-3.5 w-3.5" /> Promo code
      </div>

      {coupon ? (
        <div className="flex items-center justify-between rounded bg-muted px-2 py-1.5 text-xs">
          <span className="font-semibold text-foreground">
            {coupon.code} · {coupon.label}
          </span>
          <button
            type="button"
            aria-label="Remove promo code"
            onClick={() => {
              remove();
              toast.success("Promo code removed");
            }}
            className="text-muted-foreground hover:text-destructive"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter code"
            maxLength={20}
            className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs uppercase text-foreground outline-none focus:ring-2 focus:ring-accent"
          />
          <button
            type="button"
            onClick={() => {
              const res = apply(code, subtotal);
              res.ok ? toast.success(res.message) : toast.error(res.message);
              if (res.ok) setCode("");
            }}
            className="rounded-md bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground hover:brightness-110"
          >
            Apply
          </button>
        </div>
      )}

      {!coupon && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Try: {COUPONS.map((c) => c.code).join(", ")}
        </p>
      )}
    </div>
  );
}
