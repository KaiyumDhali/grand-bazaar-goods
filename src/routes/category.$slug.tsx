import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { api, ApiError } from "@/lib/api";
import { useProducts } from "@/lib/queries";
import { GridSkeleton, LoadError } from "@/components/QueryStatus";

export const Route = createFileRoute("/category/$slug")({
  component: CategoryPage,
  notFoundComponent: () => (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Category not found</h1>
        <Link to="/" className="mt-4 inline-block text-link hover:underline">
          Back to home
        </Link>
      </main>
      <SiteFooter />
    </div>
  ),
  loader: async ({ params }) => {
    try {
      const cat = await api.category(params.slug);
      return { cat };
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) throw notFound();
      throw e;
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.cat.name ?? "Category"} — Shopio.bd` },
      {
        name: "description",
        content: `Shop ${loaderData?.cat.name ?? ""} on Shopio.bd with great deals and fast delivery.`,
      },
    ],
  }),
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { cat } = Route.useLoaderData();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"featured" | "price-asc" | "price-desc" | "newest" | "rating">(
    "featured",
  );
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);
  const q = debounced.trim();

  const productsQuery = useProducts({
    category: slug,
    q: q || undefined,
    sort: sort === "featured" ? "relevance" : sort,
    page,
    perPage: PAGE_SIZE,
  });
  const pageItems = productsQuery.data?.data ?? [];
  const total = productsQuery.data?.meta.total ?? 0;
  const totalPages = Math.max(1, productsQuery.data?.meta.last_page ?? 1);
  const currentPage = Math.min(page, totalPages);

  // Reset to first page when filters change
  useEffect(() => {
    setPage(1);
  }, [slug, q, sort]);

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-2 py-6 md:px-4">
        <nav className="mb-4 text-sm text-muted-foreground">
          <Link to="/" className="text-link hover:underline">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{cat.name}</span>
        </nav>

        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="text-2xl font-extrabold text-foreground md:text-3xl">{cat.name}</h1>
          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search in ${cat.name}...`}
              className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none ring-accent focus:ring-2"
            />
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? "result" : "results"}
            {q && ` for "${q}"`}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Sort by:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none ring-accent focus:ring-2"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest</option>
              <option value="rating">Avg. Rating</option>
            </select>
          </label>
        </div>

        {productsQuery.isLoading ? (
          <GridSkeleton count={8} />
        ) : productsQuery.isError ? (
          <LoadError error={productsQuery.error} onRetry={() => productsQuery.refetch()} />
        ) : pageItems.length === 0 ? (
          <div className="rounded-md bg-card p-10 text-center shadow-[var(--shadow-card)]">
            <p className="text-muted-foreground">
              {q ? `No products match "${q}" in ${cat.name}.` : "No products in this category yet."}
            </p>
            <Link to="/" className="mt-4 inline-block text-link hover:underline">
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {pageItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => setPage(n)}
                    className={`h-9 min-w-9 rounded-md border px-3 text-sm ${
                      n === currentPage
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-background"
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
