import { useState } from "react";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";
import { useCoupon } from "@/context/CouponContext";
import { usePublicCoupons } from "@/lib/queries";

export function CouponBox({ subtotal }: { subtotal: number }) {
  const { coupon, apply, remove } = useCoupon();
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const { data: publicCoupons } = usePublicCoupons();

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
            disabled={checking || !code.trim()}
            onClick={async () => {
              setChecking(true);
              const res = await apply(code, subtotal);
              setChecking(false);
              if (res.ok) {
                toast.success(res.message);
                setCode("");
              } else {
                toast.error(res.message);
              }
            }}
            className="rounded-md bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground hover:brightness-110 disabled:opacity-60"
          >
            {checking ? "..." : "Apply"}
          </button>
        </div>
      )}

      {!coupon && publicCoupons && publicCoupons.length > 0 && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Try: {publicCoupons.map((c) => c.code).join(", ")}
        </p>
      )}
    </div>
  );
}
