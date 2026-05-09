import { Link } from "@tanstack/react-router";
import type { Category } from "@/data/mock";

export function CategoryCard({ category }: { category: Category }) {
  const slug = category.href.split("/").pop() ?? "";
  return (
    <article className="group flex flex-col rounded-md bg-card p-4 shadow-[var(--shadow-card)] transition-[var(--transition-smooth)] hover:shadow-[var(--shadow-card-hover)]">
      <h3 className="mb-3 text-base font-bold text-foreground">{category.name}</h3>
      <Link
        to="/category/$slug"
        params={{ slug }}
        className="block aspect-square overflow-hidden rounded bg-muted/40"
      >
        <img
          src={category.image}
          alt={category.name}
          loading="lazy"
          className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
        />
      </Link>
      <Link
        to="/category/$slug"
        params={{ slug }}
        className="mt-3 text-sm font-medium text-link hover:text-link-hover hover:underline"
      >
        Shop now
      </Link>
    </article>
  );
}
