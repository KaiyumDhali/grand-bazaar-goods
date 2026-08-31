import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, MapPin, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useOrders } from "@/context/OrdersContext";
import { useCart } from "@/context/CartContext";
import { products } from "@/data/mock";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "Your Orders — Shopio.bd" },
      { name: "description", content: "Track, review and reorder your Shopio.bd purchases." },
      { property: "og:title", content: "Your Orders — Shopio.bd" },
      { property: "og:description", content: "Track, review and reorder your Shopio.bd purchases." },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  const { orders, cancelOrder } = useOrders();
  const { addItem } = useCart();

  const buyAgain = (id: string, qty: number) => {
    const p = products.find((x) => x.id === id);
    if (!p) return toast.error("Product no longer available");
    addItem(p, qty);
    toast.success("Added to cart");
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-2 pb-12 pt-4 md:px-4">
        <h1 className="mb-4 text-2xl font-extrabold text-foreground">Your Orders</h1>

        {orders.length === 0 ? (
          <div className="rounded-md bg-card p-10 text-center shadow-[var(--shadow-card)]">
            <Package className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-semibold text-foreground">No orders yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Once you place an order it will show up here.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <article key={o.id} className="overflow-hidden rounded-md bg-card shadow-[var(--shadow-card)]">
                <header className="flex flex-wrap items-center gap-6 border-b border-border bg-muted/50 px-4 py-3 text-xs">
                  <div>
                    <div className="text-muted-foreground">Order placed</div>
                    <div className="font-semibold text-foreground">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Total</div>
                    <div className="font-semibold text-foreground">${o.total.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Ship to</div>
                    <div className="font-semibold text-foreground">{o.shippingAddress.fullName}</div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="text-muted-foreground">Order # {o.id}</div>
                    <span className="mt-0.5 inline-block rounded-full bg-secondary px-2 py-0.5 font-bold text-secondary-foreground">
                      {o.status}
                    </span>
                  </div>
                </header>

                <div className="space-y-4 p-4">
                  {o.items.map((i) => (
                    <div key={i.id} className="flex gap-4">
                      <img src={i.image} alt={i.title} className="h-20 w-20 shrink-0 rounded bg-muted/40 object-contain p-1" />
                      <div className="min-w-0 flex-1">
                        <Link
                          to="/product/$productId"
                          params={{ productId: i.id }}
                          className="line-clamp-2 text-sm font-semibold text-link hover:underline"
                        >
                          {i.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Qty: {i.quantity} · ${i.price.toFixed(2)} each
                        </p>
                        <button
                          onClick={() => buyAgain(i.id, i.quantity)}
                          className="mt-2 rounded-full bg-[image:var(--gradient-cta)] px-4 py-1.5 text-xs font-bold text-accent-foreground hover:brightness-95"
                        >
                          Buy it again
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="grid gap-3 border-t border-border pt-3 text-xs text-muted-foreground sm:grid-cols-2">
                    <p className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-foreground" />
                      {o.shippingAddress.address}, {o.shippingAddress.city} {o.shippingAddress.postalCode}, {o.shippingAddress.country}
                    </p>
                    <p className="flex items-start gap-2">
                      <CreditCard className="h-4 w-4 shrink-0 text-foreground" />
                      Paid with {o.paymentMethod}
                    </p>
                  </div>

                  {o.status === "Processing" && (
                    <button
                      onClick={() => {
                        cancelOrder(o.id);
                        toast.success("Order cancelled");
                      }}
                      className="text-xs text-destructive hover:underline"
                    >
                      Cancel order
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
