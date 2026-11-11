import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { GridSkeleton, LoadError } from "@/components/QueryStatus";
import { useCategories, useProducts } from "@/lib/queries";

type SearchParams = { q?: string; sort?: string };

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    q: typeof search.q === "string" ? search.q : "",
    sort: typeof search.sort === "string" ? search.sort : "relevance",
  }),
  head: () => ({
    meta: [
      { title: "Search Results — Shopio.bd" },
      { name: "description", content: "Find products across every category on Shopio.bd." },
      { property: "og:title", content: "Search Results — Shopio.bd" },
      { property: "og:description", content: "Find products across every category on Shopio.bd." },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "", sort = "relevance" } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const [input, setInput] = useState(q);
  const [cats, setCats] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState(1500);
  const [minRating, setMinRating] = useState(0);

  const term = q.trim();
  const { data: categories = [] } = useCategories();
  const productsQuery = useProducts({
    q: term || undefined,
    category: cats.length ? cats.join(",") : undefined,
    // The slider tops out at 1500, which means "no upper limit".
    maxPrice: maxPrice < 1500 ? maxPrice : undefined,
    minRating: minRating > 0 ? minRating : undefined,
    sort,
    perPage: 60,
  });
  const list = productsQuery.data?.data ?? [];
  const total = productsQuery.data?.meta.total ?? 0;

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-2 pb-12 pt-4 md:px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ search: { q: input, sort } });
          }}
          className="mb-4 flex h-10 max-w-xl overflow-hidden rounded-md border border-border bg-card"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search all products"
            className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
          />
          <button className="flex items-center bg-accent px-4 text-accent-foreground">
            <SearchIcon className="h-4 w-4" />
          </button>
        </form>

        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <aside className="h-fit rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
            <h2 className="mb-2 text-sm font-bold text-foreground">Category</h2>
            <ul className="space-y-1 text-sm">
              {categories.map((c) => {
                const slug = c.slug;
                return (
                  <li key={c.id}>
                    <label className="flex cursor-pointer items-center gap-2 text-muted-foreground hover:text-foreground">
                      <input
                        type="checkbox"
                        checked={cats.includes(slug)}
                        onChange={(e) =>
                          setCats((prev) =>
                            e.target.checked ? [...prev, slug] : prev.filter((s) => s !== slug),
                          )
                        }
                      />
                      {c.name}
                    </label>
                  </li>
                );
              })}
            </ul>

            <h2 className="mb-2 mt-5 text-sm font-bold text-foreground">Max price: ${maxPrice}</h2>
            <input
              type="range"
              min={50}
              max={1500}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-accent"
            />

            <h2 className="mb-2 mt-5 text-sm font-bold text-foreground">Customer rating</h2>
            <ul className="space-y-1 text-sm">
              {[4.5, 4, 3, 0].map((r) => (
                <li key={r}>
                  <button
                    onClick={() => setMinRating(r)}
                    className={`hover:underline ${minRating === r ? "font-bold text-foreground" : "text-muted-foreground"}`}
                  >
                    {r === 0 ? "All ratings" : `${r} stars & up`}
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md bg-card px-4 py-3 shadow-[var(--shadow-card)]">
              <p className="text-sm text-muted-foreground">
                <span className="font-bold text-foreground">{total}</span> results
                {term && (
                  <>
                    {" "}
                    for “<span className="font-bold text-foreground">{term}</span>”
                  </>
                )}
              </p>
              <select
                value={sort}
                onChange={(e) => navigate({ search: { q, sort: e.target.value } })}
                className="rounded border border-border bg-background px-2 py-1 text-sm"
              >
                <option value="relevance">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Avg. Customer Review</option>
              </select>
            </div>

            {productsQuery.isLoading ? (
              <GridSkeleton count={8} />
            ) : productsQuery.isError ? (
              <LoadError error={productsQuery.error} onRetry={() => productsQuery.refetch()} />
            ) : list.length === 0 ? (
              <div className="rounded-md bg-card p-12 text-center text-muted-foreground shadow-[var(--shadow-card)]">
                No products matched your search.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {list.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
