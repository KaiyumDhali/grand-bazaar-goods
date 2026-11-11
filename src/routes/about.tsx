import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Shopio.bd — Our Story" },
      {
        name: "description",
        content:
          "Learn how Shopio.bd connects millions of buyers with trusted sellers across Bangladesh.",
      },
      { property: "og:title", content: "About Shopio.bd — Our Story" },
      {
        property: "og:description",
        content: "How Shopio.bd connects buyers with trusted sellers across Bangladesh.",
      },
    ],
  }),
  component: AboutPage,
});

const stats = [
  { k: "12M+", v: "Products listed" },
  { k: "40K+", v: "Active sellers" },
  { k: "64", v: "Districts covered" },
  { k: "4.6/5", v: "Average rating" },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] px-4 pb-12 pt-6">
        <h1 className="text-3xl font-extrabold text-foreground">About Shopio.bd</h1>
        <p className="mt-3 text-muted-foreground">
          Shopio.bd is a marketplace built for Bangladesh — bringing electronics, fashion, home
          essentials and more from verified sellers to your doorstep with fast, reliable delivery
          and buyer protection on every order.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.v}
              className="rounded-md bg-card p-4 text-center shadow-[var(--shadow-card)]"
            >
              <div className="text-2xl font-extrabold text-foreground">{s.k}</div>
              <div className="text-xs text-muted-foreground">{s.v}</div>
            </div>
          ))}
        </div>

        <h2 className="mt-8 text-xl font-bold text-foreground">Our mission</h2>
        <p className="mt-2 text-muted-foreground">
          Make quality products affordable and accessible for everyone, while giving local sellers
          the tools to grow a modern online business.
        </p>

        <h2 className="mt-6 text-xl font-bold text-foreground">Sell with us</h2>
        <p className="mt-2 text-muted-foreground">
          Thousands of merchants use Shopio.bd to reach new customers. Onboarding takes minutes, and
          you only pay when you sell.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
