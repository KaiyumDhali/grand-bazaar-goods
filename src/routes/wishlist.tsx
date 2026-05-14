import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, Trash2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { products } from "@/data/mock";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { title: "Your Wishlist — shopio.bd" },
      { name: "description", content: "Saved items you love, ready when you are." },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { items, remove, clear } = useWishlist();
  const { addItem } = useCart();

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Heart className="h-6 w-6 fill-deal text-deal" />
            Your Wishlist
            <span className="text-base font-normal text-muted-foreground">({items.length})</span>
          </h1>
          {items.length > 0 && (
            <button
              onClick={() => {
                clear();
                toast.success("Wishlist cleared");
              }}
              className="text-sm text-link hover:text-link-hover hover:underline"
            >
              Clear all
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-md bg-card p-12 text-center shadow-[var(--shadow-card)]">
            <Heart className="mx-auto h-12 w-12 text-muted-foreground/40" />
            <h2 className="mt-4 text-lg font-semibold">Your wishlist is empty</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tap the heart on any product to save it here.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-semibold text-accent-foreground hover:brightness-95"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((item) => {
              const full = products.find((p) => p.id === item.id);
              return (
                <article
                  key={item.id}
                  className="flex flex-col rounded-md bg-card p-3 shadow-[var(--shadow-card)]"
                >
                  <Link
                    to="/product/$productId"
                    params={{ productId: item.id }}
                    className="flex flex-1 flex-col"
                  >
                    <div className="mb-3 aspect-square overflow-hidden rounded bg-muted/40">
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-contain p-3"
                      />
                    </div>
                    <h3 className="line-clamp-2 text-sm font-medium hover:text-link-hover">
                      {item.title}
                    </h3>
                    <div className="mt-1 text-base font-bold">${item.price.toFixed(2)}</div>
                  </Link>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => {
                        if (full) {
                          addItem(full, 1);
                          toast.success("Added to cart");
                        }
                      }}
                      className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[image:var(--gradient-cta)] py-1.5 text-xs font-semibold text-accent-foreground hover:brightness-95"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Add
                    </button>
                    <button
                      onClick={() => {
                        remove(item.id);
                        toast.success("Removed from wishlist");
                      }}
                      aria-label="Remove from wishlist"
                      className="rounded-full border border-border p-1.5 text-muted-foreground hover:bg-muted"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
