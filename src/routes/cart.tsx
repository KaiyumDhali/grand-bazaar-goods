import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2, ShoppingCart } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useCart } from "@/context/CartContext";
import { useCoupon } from "@/context/CouponContext";
import { CouponBox } from "@/components/CouponBox";
import { RecentlyViewed } from "@/components/RecentlyViewed";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — Shopio.bd" },
      { name: "description", content: "Review items in your shopping cart." },
      { property: "og:title", content: "Your Cart — Shopio.bd" },
      { property: "og:description", content: "Review items in your shopping cart." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, totalCount, totalPrice, updateQuantity, removeItem, clear } = useCart();
  const { discountFor, freeShipping } = useCoupon();
  const discount = discountFor(totalPrice);
  const shipping = freeShipping || totalPrice > 50 || totalPrice === 0 ? 0 : 5.99;
  const tax = (totalPrice - discount) * 0.05;
  const grandTotal = totalPrice - discount + shipping + tax;

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-2 pb-12 pt-4 md:px-4">
        <h1 className="mb-4 text-3xl font-extrabold text-foreground">Shopping Cart</h1>

        {items.length === 0 ? (
          <div className="rounded-md bg-card p-12 text-center shadow-[var(--shadow-card)]">
            <ShoppingCart className="mx-auto h-16 w-16 text-muted-foreground/40" />
            <h2 className="mt-4 text-xl font-bold text-foreground">Your cart is empty</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Browse our deals and add something you love.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Items */}
            <section className="rounded-md bg-card p-4 shadow-[var(--shadow-card)] lg:col-span-9">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-lg font-bold text-foreground">
                  {totalCount} {totalCount === 1 ? "item" : "items"}
                </h2>
                <button
                  onClick={clear}
                  className="text-xs text-link hover:underline"
                >
                  Clear cart
                </button>
              </div>

              <ul className="divide-y divide-border">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-4 py-4">
                    <Link
                      to="/product/$productId"
                      params={{ productId: item.id }}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded bg-muted/40"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-contain p-2"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col">
                      <Link
                        to="/product/$productId"
                        params={{ productId: item.id }}
                        className="line-clamp-2 text-sm font-semibold text-foreground hover:text-link-hover"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 text-xs text-[oklch(0.55_0.18_145)] font-bold">
                        In Stock
                      </p>

                      <div className="mt-auto flex items-center gap-3 pt-2">
                        <div className="inline-flex items-center rounded-full border border-border bg-background">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="flex h-7 w-7 items-center justify-center hover:bg-muted"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-7 px-2 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="flex h-7 w-7 items-center justify-center hover:bg-muted"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="h-4 w-px bg-border" />
                        <button
                          onClick={() => removeItem(item.id)}
                          className="inline-flex items-center gap-1 text-xs text-link hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-lg font-bold text-foreground">
                        ${(item.price * item.quantity).toFixed(2)}
                      </div>
                      {item.quantity > 1 && (
                        <div className="text-xs text-muted-foreground">
                          ${item.price.toFixed(2)} each
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="border-t border-border pt-3 text-right text-base">
                Subtotal ({totalCount} {totalCount === 1 ? "item" : "items"}):{" "}
                <span className="font-bold text-foreground">
                  ${totalPrice.toFixed(2)}
                </span>
              </div>
            </section>

            {/* Summary */}
            <aside className="lg:col-span-3">
              <div className="sticky top-32 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
                {totalPrice > 50 && (
                  <p className="mb-2 text-xs text-[oklch(0.55_0.18_145)]">
                    ✓ Your order qualifies for FREE shipping.
                  </p>
                )}
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Subtotal</dt>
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
                  <span className="text-base font-bold text-foreground">Total</span>
                  <span className="text-2xl font-extrabold text-deal">
                    ${grandTotal.toFixed(2)}
                  </span>
                </div>
                <Link
                  to="/checkout"
                  className="mt-4 block w-full rounded-full bg-[image:var(--gradient-cta)] py-2.5 text-center text-sm font-bold text-accent-foreground transition-[var(--transition-smooth)] hover:brightness-95"
                >
                  Proceed to Checkout
                </Link>
                <Link
                  to="/"
                  className="mt-2 block w-full rounded-full border border-border py-2 text-center text-sm font-semibold text-foreground hover:bg-muted"
                >
                  Continue shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
        <RecentlyViewed />
      </main>
      <SiteFooter />
    </div>
  );
}
