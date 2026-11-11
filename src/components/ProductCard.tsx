import { Link } from "@tanstack/react-router";
import { Star, Heart } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const wishlisted = has(product.id);
  const outOfStock = product.inStock === false;
  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <article className="group flex h-full flex-col rounded-md bg-card p-3 shadow-[var(--shadow-card)] transition-[var(--transition-smooth)] hover:shadow-[var(--shadow-card-hover)]">
      <Link
        to="/product/$productId"
        params={{ productId: product.id }}
        className="flex flex-1 flex-col"
      >
        <div className="relative mb-3 aspect-square overflow-hidden rounded bg-muted/40">
          {product.badge && (
            <span className="absolute left-2 top-2 z-10 rounded bg-deal px-2 py-0.5 text-xs font-bold text-primary-foreground">
              {product.badge}
            </span>
          )}
          <button
            type="button"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const added = toggle(product);
              toast.success(added ? "Added to wishlist" : "Removed from wishlist");
            }}
            className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 shadow-sm transition hover:scale-110 hover:bg-background"
          >
            <Heart
              className={`h-4 w-4 transition ${
                wishlisted ? "fill-deal text-deal" : "text-muted-foreground"
              }`}
            />
          </button>
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        <h3 className="line-clamp-2 text-sm font-medium text-foreground hover:text-link-hover">
          {product.title}
        </h3>

        <div className="mt-1 flex items-center gap-1">
          <div className="flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < Math.round(product.rating)
                    ? "fill-rating text-rating"
                    : "text-muted-foreground/30"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-link">{product.reviews.toLocaleString()}</span>
        </div>

        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-xs text-muted-foreground">$</span>
          <span className="text-xl font-bold text-foreground">
            {Math.floor(product.price)}
            <span className="align-top text-xs">{(product.price % 1).toFixed(2).slice(1)}</span>
          </span>
          {product.oldPrice && (
            <>
              <span className="text-xs text-muted-foreground line-through">
                ${product.oldPrice.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-deal">-{discount}%</span>
            </>
          )}
        </div>

        {product.prime && (
          <div className="mt-1 text-xs">
            <span className="font-bold text-link">prime</span>
            <span className="ml-1 text-muted-foreground">FREE delivery</span>
          </div>
        )}
      </Link>

      <button
        disabled={outOfStock}
        onClick={async () => {
          if (await addItem(product, 1)) toast.success(`Added ${product.title} to cart`);
        }}
        className="mt-3 rounded-full bg-[image:var(--gradient-cta)] py-1.5 text-xs font-semibold text-accent-foreground transition-[var(--transition-smooth)] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {outOfStock ? "Out of stock" : "Add to Cart"}
      </button>
    </article>
  );
}
