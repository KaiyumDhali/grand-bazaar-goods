import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, Heart, MapPin, CreditCard, ShieldCheck, HelpCircle } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useOrders } from "@/context/OrdersContext";
import { useWishlist } from "@/context/WishlistContext";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your Account — Shopio.bd" },
      { name: "description", content: "Manage your orders, wishlist, addresses and payment options." },
      { property: "og:title", content: "Your Account — Shopio.bd" },
      { property: "og:description", content: "Manage your orders, wishlist, addresses and payment options." },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { orders } = useOrders();
  const { count } = useWishlist();

  const tiles = [
    { to: "/orders" as const, icon: Package, title: "Your Orders", desc: `${orders.length} order(s) placed` },
    { to: "/wishlist" as const, icon: Heart, title: "Your Wish List", desc: `${count} saved item(s)` },
    { to: "/cart" as const, icon: CreditCard, title: "Your Cart", desc: "Review items before checkout" },
    { to: "/help" as const, icon: HelpCircle, title: "Customer Service", desc: "Help with orders & returns" },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1100px] px-2 pb-12 pt-4 md:px-4">
        <h1 className="mb-4 text-2xl font-extrabold text-foreground">Your Account</h1>

        <div className="grid gap-3 sm:grid-cols-2">
          {tiles.map((t) => (
            <Link
              key={t.title}
              to={t.to}
              className="flex gap-4 rounded-md bg-card p-4 shadow-[var(--shadow-card)] transition hover:shadow-lg"
            >
              <t.icon className="h-8 w-8 shrink-0 text-secondary" />
              <div>
                <h2 className="font-bold text-foreground">{t.title}</h2>
                <p className="text-sm text-muted-foreground">{t.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-bold text-foreground">
              <MapPin className="h-4 w-4" /> Default address
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {orders[0]
                ? `${orders[0].shippingAddress.address}, ${orders[0].shippingAddress.city} ${orders[0].shippingAddress.postalCode}, ${orders[0].shippingAddress.country}`
                : "No address saved yet — it will be stored after your first order."}
            </p>
          </div>
          <div className="rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-bold text-foreground">
              <ShieldCheck className="h-4 w-4" /> Login & security
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              This is a demo storefront — account data is stored locally in your browser.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
