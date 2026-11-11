import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, MapPin, CreditCard, Search } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useOrders } from "@/context/OrdersContext";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { api, errorMessage } from "@/lib/api";
import type { Order, OrderItem } from "@/lib/types";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "Your Orders — Shopio.bd" },
      { name: "description", content: "Track, review and reorder your Shopio.bd purchases." },
      { property: "og:title", content: "Your Orders — Shopio.bd" },
      {
        property: "og:description",
        content: "Track, review and reorder your Shopio.bd purchases.",
      },
    ],
  }),
  component: OrdersPage,
});

const statusStyle: Record<Order["status"], string> = {
  Processing: "bg-secondary text-secondary-foreground",
  Shipped: "bg-accent text-accent-foreground",
  Delivered: "bg-[oklch(0.55_0.18_145)] text-white",
  Cancelled: "bg-destructive/10 text-destructive",
};

function OrderCard({
  order: o,
  onCancel,
  onBuyAgain,
}: {
  order: Order;
  onCancel?: (id: string) => void;
  onBuyAgain: (item: OrderItem) => void;
}) {
  return (
    <article className="overflow-hidden rounded-md bg-card shadow-[var(--shadow-card)]">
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
          <span
            className={`mt-0.5 inline-block rounded-full px-2 py-0.5 font-bold ${statusStyle[o.status]}`}
          >
            {o.status}
          </span>
        </div>
      </header>

      <div className="space-y-4 p-4">
        {o.items.map((i) => (
          <div key={i.id} className="flex gap-4">
            <img
              src={i.image ?? undefined}
              alt={i.title}
              className="h-20 w-20 shrink-0 rounded bg-muted/40 object-contain p-1"
            />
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
                onClick={() => onBuyAgain(i)}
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
            {o.shippingAddress.address}, {o.shippingAddress.city} {o.shippingAddress.postalCode},{" "}
            {o.shippingAddress.country}
          </p>
          <p className="flex items-start gap-2">
            <CreditCard className="h-4 w-4 shrink-0 text-foreground" />
            {o.paymentMethod} · payment {o.paymentStatus}
          </p>
        </div>

        {o.discount > 0 && (
          <p className="text-xs text-muted-foreground">
            Promo {o.couponCode ?? ""} saved you ${o.discount.toFixed(2)}
          </p>
        )}

        {onCancel && o.status === "Processing" && (
          <button
            onClick={() => onCancel(o.id)}
            className="text-xs text-destructive hover:underline"
          >
            Cancel order
          </button>
        )}
      </div>
    </article>
  );
}

function TrackOrder({ onBuyAgain }: { onBuyAgain: (item: OrderItem) => void }) {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<Order | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFound(null);
    try {
      setFound(await api.orders.track(orderNumber.trim(), email.trim()));
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't find an order matching those details."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-6 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
      <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
        <Search className="h-4 w-4" /> Track an order
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Enter the order number and the email used at checkout.
      </p>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="SHP-12345678"
          required
          className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
        />
        <button
          disabled={busy}
          className="rounded-full bg-[image:var(--gradient-cta)] px-5 py-2 text-sm font-bold text-accent-foreground disabled:opacity-60"
        >
          {busy ? "Searching..." : "Track"}
        </button>
      </form>
      {found && (
        <div className="mt-4">
          <OrderCard order={found} onBuyAgain={onBuyAgain} />
        </div>
      )}
    </section>
  );
}

function OrdersPage() {
  const { orders, loading, canCancel, cancelOrder } = useOrders();
  const { addItem } = useCart();
  const { user } = useAuth();

  const buyAgain = async (item: OrderItem) => {
    const ok = await addItem(
      { id: item.id, title: item.title, price: item.price, image: item.image ?? "" },
      item.quantity,
    );
    if (ok) toast.success("Added to cart");
  };

  const cancel = async (id: string) => {
    try {
      await cancelOrder(id);
      toast.success("Order cancelled");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-2 pb-12 pt-4 md:px-4">
        <h1 className="mb-4 text-2xl font-extrabold text-foreground">Your Orders</h1>

        {!user && (
          <>
            <p className="mb-4 rounded-md bg-card p-3 text-sm text-muted-foreground shadow-[var(--shadow-card)]">
              <Link to="/login" className="font-semibold text-link hover:underline">
                Sign in
              </Link>{" "}
              to see all your orders on any device. Orders placed as a guest are only remembered in
              this browser.
            </p>
            <TrackOrder onBuyAgain={buyAgain} />
          </>
        )}

        {loading && orders.length === 0 ? (
          <div className="h-40 animate-pulse rounded-md bg-muted/60" aria-busy="true" />
        ) : orders.length === 0 ? (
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
              <OrderCard
                key={o.id}
                order={o}
                onCancel={canCancel ? cancel : undefined}
                onBuyAgain={buyAgain}
              />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
