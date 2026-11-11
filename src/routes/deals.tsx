import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { GridSkeleton, LoadError } from "@/components/QueryStatus";
import { useDeals } from "@/lib/queries";

export const Route = createFileRoute("/deals")({
  head: () => ({
    meta: [
      { title: "Today's Deals — Shopio.bd" },
      {
        name: "description",
        content: "Limited-time offers and lightning deals with big discounts on Shopio.bd.",
      },
      { property: "og:title", content: "Today's Deals — Shopio.bd" },
      {
        property: "og:description",
        content: "Limited-time offers and lightning deals with big discounts.",
      },
    ],
  }),
  component: DealsPage,
});

function useCountdown() {
  const [left, setLeft] = useState("--:--:--");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const ms = end.getTime() - now.getTime();
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setLeft(
        `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return left;
}

function DealsPage() {
  const left = useCountdown();
  const dealsQuery = useDeals();
  const deals = dealsQuery.data?.deals ?? [];
  const rest = dealsQuery.data?.others ?? [];

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-2 pb-12 pt-4 md:px-4">
        <section className="rounded-md bg-[image:var(--gradient-cta)] p-6 text-accent-foreground shadow-[var(--shadow-card)]">
          <h1 className="text-3xl font-extrabold">Today&apos;s Deals</h1>
          <p className="mt-1 text-sm font-medium">
            Lightning deals end in <span className="font-extrabold tabular-nums">{left}</span>
          </p>
        </section>

        <section className="mt-6 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-4 text-xl font-extrabold text-foreground">Discounted right now</h2>
          {dealsQuery.isLoading ? (
            <GridSkeleton />
          ) : dealsQuery.isError ? (
            <LoadError error={dealsQuery.error} onRetry={() => dealsQuery.refetch()} />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {deals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-6 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-4 text-xl font-extrabold text-foreground">More to explore</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {rest.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
