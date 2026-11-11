import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { CategoryCard } from "@/components/CategoryCard";
import { GridSkeleton, LoadError } from "@/components/QueryStatus";
import { useCategories, useProducts } from "@/lib/queries";
import heroBanner from "@/assets/hero-banner.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shopio.bd — Online Shopping for Electronics, Fashion & More" },
      {
        name: "description",
        content:
          "Shop millions of products at Shopio.bd. Best deals on electronics, fashion, home, and more. Fast delivery across Bangladesh.",
      },
      { property: "og:title", content: "Shopio.bd — Big Online Marketplace" },
      {
        property: "og:description",
        content: "Discover deals, top brands, and free delivery on millions of items.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const categoriesQuery = useCategories();
  const productsQuery = useProducts({ perPage: 12, sort: "relevance" });
  const categories = categoriesQuery.data ?? [];
  const products = productsQuery.data?.data ?? [];
  const dealProducts = products.filter((p) => p.oldPrice).slice(0, 4);
  const dealIds = new Set(dealProducts.map((p) => p.id));
  const moreProducts = products.filter((p) => !dealIds.has(p.id));

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />

      <main className="mx-auto max-w-[1500px] px-2 pb-8 md:px-4">
        {/* Hero */}
        <section className="relative -mx-2 mt-0 overflow-hidden md:-mx-4">
          <img
            src={heroBanner}
            alt="Big sale on electronics, headphones, smartwatches and laptops"
            width={1920}
            height={640}
            className="h-[220px] w-full object-cover sm:h-[320px] md:h-[420px]"
          />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-muted/60 to-transparent" />
          <div className="absolute left-4 top-6 max-w-md md:left-12 md:top-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-foreground/80">
              Mega Sale · 24h only
            </p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight text-primary-foreground drop-shadow md:text-5xl">
              Up to 60% off
              <br />
              top tech & gadgets
            </h1>
            <Link
              to="/deals"
              className="mt-4 inline-block rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground shadow hover:brightness-95"
            >
              Shop the deals
            </Link>
          </div>
        </section>

        {/* Floating cards row */}
        <section className="-mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.slice(0, 4).map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </section>

        {/* Today's Deals */}
        <section className="mt-8 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-extrabold text-foreground">Today's Deals</h2>
            <Link to="/deals" className="text-sm text-link hover:text-link-hover hover:underline">
              See all deals
            </Link>
          </div>
          {productsQuery.isLoading ? (
            <GridSkeleton />
          ) : productsQuery.isError ? (
            <LoadError error={productsQuery.error} onRetry={() => productsQuery.refetch()} />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {dealProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Shop by Category */}
        <section className="mt-8">
          <h2 className="mb-4 text-2xl font-extrabold text-foreground">Shop by Category</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.slice(4).map((c) => (
              <CategoryCard key={c.id} category={c} />
            ))}
          </div>
        </section>

        {/* More to explore */}
        <section className="mt-8 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-extrabold text-foreground">More to explore</h2>
            <Link
              to="/search"
              search={{ q: "", sort: "relevance" }}
              className="text-sm text-link hover:text-link-hover hover:underline"
            >
              View more
            </Link>
          </div>
          {productsQuery.isLoading ? (
            <GridSkeleton />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {moreProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Promo banner */}
        <section className="mt-8 overflow-hidden rounded-md bg-[image:var(--gradient-hero)] px-6 py-10 text-center text-primary-foreground">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Shopio Prime
          </p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">
            Free 2-day delivery, every order
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/80">
            Join 200M+ members enjoying exclusive deals, free shipping, and more.
          </p>
          <button className="mt-5 rounded-full bg-[image:var(--gradient-cta)] px-7 py-2 text-sm font-bold text-accent-foreground hover:brightness-95">
            Try Prime free
          </button>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
