import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { CheckCircle2, CreditCard, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useCart } from "@/context/CartContext";
import { useOrders } from "@/context/OrdersContext";
import { useCoupon } from "@/context/CouponContext";
import { useAuth } from "@/context/AuthContext";
import { CouponBox } from "@/components/CouponBox";
import { api, ApiError, errorMessage } from "@/lib/api";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Shopio.bd" },
      { name: "description", content: "Complete your order securely." },
      { property: "og:title", content: "Checkout — Shopio.bd" },
      { property: "og:description", content: "Complete your order securely." },
    ],
  }),
  component: CheckoutPage,
});

const shippingSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z.string().trim().min(6, "Phone number is required").max(20),
  email: z.string().trim().email("Invalid email").max(255),
  address: z.string().trim().min(5, "Address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  country: z.string().trim().min(2).max(80),
});

type ShippingForm = z.infer<typeof shippingSchema>;
type PaymentMethod = "card" | "cod" | "wallet";

const initialForm: ShippingForm = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  postalCode: "",
  country: "Bangladesh",
};

function CheckoutPage() {
  const navigate = useNavigate();
  const { items, totalCount, totalPrice, clear } = useCart();
  const { user } = useAuth();
  const [form, setForm] = useState<ShippingForm>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingForm, string>>>({});
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [submitting, setSubmitting] = useState(false);

  const { placeOrder } = useOrders();
  const { coupon, discountFor, freeShipping, remove: removeCoupon } = useCoupon();
  const discount = discountFor(totalPrice);
  const shipping = freeShipping || totalPrice > 50 || totalPrice === 0 ? 0 : 5.99;
  const tax = (totalPrice - discount) * 0.05;
  const grandTotal = totalPrice - discount + shipping + tax;

  // Pre-fill the form from the signed-in customer's profile and default saved address.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setForm((f) => ({
      ...f,
      fullName: f.fullName || user.name,
      email: f.email || user.email,
      phone: f.phone || user.phone || "",
    }));
    api.addresses
      .list()
      .then((list) => {
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (!def || cancelled) return;
        setForm((f) => ({
          ...f,
          fullName: f.fullName || def.fullName,
          phone: f.phone || def.phone,
          address: f.address || def.address,
          city: f.city || def.city,
          postalCode: f.postalCode || def.postalCode,
          country: def.country || f.country,
        }));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-muted/30">
        <SiteHeader />
        <main className="mx-auto max-w-[1500px] px-4 py-20 text-center">
          <h1 className="text-3xl font-extrabold text-foreground">Your cart is empty</h1>
          <p className="mt-2 text-muted-foreground">Add items before checking out.</p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground"
          >
            Continue shopping
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const setField = (k: keyof ShippingForm, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const result = shippingSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof ShippingForm, string>> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof ShippingForm;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSubmitting(true);
    try {
      // Only ids and quantities are sent: the server prices the order from its own catalogue.
      await placeOrder({
        items: items.map((i) => ({ productId: Number(i.id), quantity: i.quantity })),
        couponCode: coupon?.code ?? null,
        paymentMethod: payment,
        shippingAddress: result.data,
      });
      clear();
      removeCoupon();
      toast.success("Order placed successfully!");
      navigate({ to: "/orders" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const fieldErrors: Partial<Record<keyof ShippingForm, string>> = {};
        for (const [key, messages] of Object.entries(err.errors)) {
          const field = key.replace("shippingAddress.", "") as keyof ShippingForm;
          if (field in initialForm) fieldErrors[field] = messages[0];
        }
        if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
        // A bad promo code should not silently stay applied.
        if (err.errors.couponCode) removeCoupon();
      }
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-2 pb-12 pt-4 md:px-4">
        <h1 className="mb-4 text-3xl font-extrabold text-foreground">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: forms */}
          <div className="space-y-4 lg:col-span-8">
            {/* Shipping */}
            <section className="rounded-md bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="mb-4 flex items-center gap-2">
                <Truck className="h-5 w-5 text-foreground" />
                <h2 className="text-lg font-bold text-foreground">Shipping address</h2>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Field label="Full name" error={errors.fullName}>
                  <input
                    value={form.fullName}
                    onChange={(e) => setField("fullName", e.target.value)}
                    maxLength={100}
                    className={inputCls(errors.fullName)}
                    autoComplete="name"
                  />
                </Field>
                <Field label="Phone" error={errors.phone}>
                  <input
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    maxLength={20}
                    className={inputCls(errors.phone)}
                    autoComplete="tel"
                  />
                </Field>
                <Field label="Email" error={errors.email} className="md:col-span-2">
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    maxLength={255}
                    className={inputCls(errors.email)}
                    autoComplete="email"
                  />
                </Field>
                <Field label="Street address" error={errors.address} className="md:col-span-2">
                  <input
                    value={form.address}
                    onChange={(e) => setField("address", e.target.value)}
                    maxLength={200}
                    className={inputCls(errors.address)}
                    autoComplete="street-address"
                  />
                </Field>
                <Field label="City" error={errors.city}>
                  <input
                    value={form.city}
                    onChange={(e) => setField("city", e.target.value)}
                    maxLength={80}
                    className={inputCls(errors.city)}
                    autoComplete="address-level2"
                  />
                </Field>
                <Field label="Postal code" error={errors.postalCode}>
                  <input
                    value={form.postalCode}
                    onChange={(e) => setField("postalCode", e.target.value)}
                    maxLength={20}
                    className={inputCls(errors.postalCode)}
                    autoComplete="postal-code"
                  />
                </Field>
                <Field label="Country" error={errors.country} className="md:col-span-2">
                  <input
                    value={form.country}
                    onChange={(e) => setField("country", e.target.value)}
                    maxLength={80}
                    className={inputCls(errors.country)}
                    autoComplete="country-name"
                  />
                </Field>
              </div>
            </section>

            {/* Payment */}
            <section className="rounded-md bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="mb-4 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-foreground" />
                <h2 className="text-lg font-bold text-foreground">Payment method</h2>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <PayOption
                  active={payment === "card"}
                  onClick={() => setPayment("card")}
                  icon={<CreditCard className="h-4 w-4" />}
                  label="Credit / Debit card"
                />
                <PayOption
                  active={payment === "wallet"}
                  onClick={() => setPayment("wallet")}
                  icon={<Wallet className="h-4 w-4" />}
                  label="Mobile wallet"
                />
                <PayOption
                  active={payment === "cod"}
                  onClick={() => setPayment("cod")}
                  icon={<Truck className="h-4 w-4" />}
                  label="Cash on delivery"
                />
              </div>

              {payment === "card" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Card payments are confirmed after you place the order: our team sends you a secure
                  payment link. Your order stays <strong>Pending</strong> until payment is received.
                  We never collect card numbers on this page.
                </p>
              )}

              {payment === "wallet" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Pay with bKash, Nagad or Rocket. We'll contact you with the payment number after
                  you place the order, and the order stays Pending until the payment is confirmed.
                </p>
              )}
              {payment === "cod" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Pay in cash when your order arrives. Available within delivery zones.
                </p>
              )}
            </section>
          </div>

          {/* Right: summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-32 rounded-md bg-card p-5 shadow-[var(--shadow-card)]">
              <h2 className="mb-3 text-lg font-bold text-foreground">Order summary</h2>

              <ul className="max-h-72 space-y-3 overflow-auto pr-1">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-muted/40">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-contain p-1"
                      />
                    </div>
                    <div className="flex-1 text-sm">
                      <p className="line-clamp-2 font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                    </div>
                    <div className="text-sm font-semibold text-foreground">
                      ${(item.price * item.quantity).toFixed(2)}
                    </div>
                  </li>
                ))}
              </ul>

              <hr className="my-4 border-border" />

              <dl className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    Subtotal ({totalCount} {totalCount === 1 ? "item" : "items"})
                  </dt>
                  <dd className="text-foreground">${totalPrice.toFixed(2)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Promo discount</dt>
                    <dd className="font-semibold text-deal">-${discount.toFixed(2)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd className="text-foreground">
                    {shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tax (5%)</dt>
                  <dd className="text-foreground">${tax.toFixed(2)}</dd>
                </div>
              </dl>

              <CouponBox subtotal={totalPrice} />

              <hr className="my-3 border-border" />

              <div className="flex items-baseline justify-between">
                <span className="text-base font-bold text-foreground">Order total</span>
                <span className="text-2xl font-extrabold text-deal">${grandTotal.toFixed(2)}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-4 w-full rounded-full bg-[image:var(--gradient-cta)] py-2.5 text-sm font-bold text-accent-foreground transition-[var(--transition-smooth)] hover:brightness-95 disabled:opacity-60"
              >
                {submitting ? "Placing order..." : "Place order"}
              </button>

              <p className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-[oklch(0.55_0.18_145)]" />
                Secure checkout & buyer protection
              </p>
            </div>
          </aside>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}

function Field({
  label,
  error,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-foreground">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}

function inputCls(error?: string) {
  return `w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent ${
    error ? "border-destructive" : "border-border"
  }`;
}

function PayOption({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-md border px-3 py-3 text-left text-sm font-medium transition ${
        active
          ? "border-accent bg-accent/10 text-foreground ring-2 ring-accent"
          : "border-border bg-background text-foreground hover:border-accent"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
