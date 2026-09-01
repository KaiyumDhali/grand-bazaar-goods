import { Link } from "@tanstack/react-router";
import { useRecentlyViewed } from "@/context/RecentlyViewedContext";
import { products } from "@/data/mock";

export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const { ids, clear } = useRecentlyViewed();
  const list = ids
    .filter((id) => id !== excludeId)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is (typeof products)[number] => Boolean(p));

  if (list.length === 0) return null;

  return (
    <section className="mt-6 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-foreground">Recently viewed</h2>
        <button onClick={clear} className="text-xs text-link hover:underline">
          Clear history
        </button>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {list.map((p) => (
          <Link
            key={p.id}
            to="/product/$productId"
            params={{ productId: p.id }}
            className="group rounded border border-border p-2 transition hover:shadow-[var(--shadow-card-hover)]"
          >
            <img
              src={p.image}
              alt={p.title}
              loading="lazy"
              className="aspect-square w-full object-contain transition-transform group-hover:scale-105"
            />
            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{p.title}</p>
            <p className="text-xs font-bold text-foreground">${p.price.toFixed(2)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
