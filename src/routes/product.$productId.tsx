import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { Star, Truck, ShieldCheck, RotateCcw, Heart, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductCard } from "@/components/ProductCard";
import { ProductReviews } from "@/components/ProductReviews";
import { api, ApiError } from "@/lib/api";
import { useRelated } from "@/lib/queries";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { useRecentlyViewed } from "@/context/RecentlyViewedContext";
import { RecentlyViewed } from "@/components/RecentlyViewed";

export const Route = createFileRoute("/product/$productId")({
  loader: async ({ params }) => {
    try {
      const product = await api.product(params.productId);
      return { product };
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) throw notFound();
      throw e;
    }
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.product.title} — Shopio.bd` },
          {
            name: "description",
            content:
              loaderData.product.description ??
              `Buy ${loaderData.product.title} at the best price on Shopio.bd.`,
          },
          { property: "og:title", content: loaderData.product.title },
          {
            property: "og:description",
            content:
              loaderData.product.description ??
              `Buy ${loaderData.product.title} at the best price on Shopio.bd.`,
          },
          { property: "og:image", content: loaderData.product.image ?? "" },
          { property: "twitter:image", content: loaderData.product.image ?? "" },
        ]
      : [{ title: "Product — Shopio.bd" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold">Product not found</h1>
        <p className="mt-2 text-muted-foreground">We couldn't find what you were looking for.</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground"
        >
          Back to home
        </Link>
      </main>
      <SiteFooter />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-10 text-center">
      <p className="text-destructive">{error.message}</p>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product } = Route.useLoaderData();
  const gallery = product.images && product.images.length > 0 ? product.images : [product.image];
  const [activeImg, setActiveImg] = useState(gallery[0]);
  const [qty, setQty] = useState(1);

  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  const related = (useRelated(product.id).data ?? []).slice(0, 4);
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const navigate = useNavigate();
  const { push: pushRecent } = useRecentlyViewed();
  useEffect(() => {
    pushRecent(product);
    setActiveImg(gallery[0]);
    setQty(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const inStock = product.inStock !== false;

  const handleAddToCart = async () => {
    if (await addItem(product, qty)) toast.success(`Added ${qty} × ${product.title} to cart`);
  };

  const handleBuyNow = async () => {
    if (await addItem(product, qty)) navigate({ to: "/checkout" });
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />

      <main className="mx-auto max-w-[1500px] px-2 pb-12 pt-4 md:px-4">
        {/* Breadcrumb */}
        <nav className="mb-3 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-link hover:underline">
            Home
          </Link>
          <span className="mx-1">/</span>
          <span className="text-foreground">{product.brand ?? "Product"}</span>
          <span className="mx-1">/</span>
          <span className="line-clamp-1 inline-block max-w-[60vw] align-bottom">
            {product.title}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-6 rounded-md bg-card p-4 shadow-[var(--shadow-card)] md:grid-cols-12">
          {/* Gallery */}
          <section className="md:col-span-5">
            <div className="flex gap-3">
              {/* Thumbs */}
              <div className="flex flex-col gap-2">
                {gallery.map((src: string) => (
                  <button
                    key={src}
                    onClick={() => setActiveImg(src)}
                    className={`h-14 w-14 overflow-hidden rounded border bg-muted/40 transition ${
                      activeImg === src
                        ? "border-accent ring-2 ring-accent"
                        : "border-border hover:border-accent"
                    }`}
                    aria-label="View image"
                  >
                    <img src={src} alt="" className="h-full w-full object-contain p-1" />
                  </button>
                ))}
              </div>

              {/* Main image */}
              <div className="relative flex-1 overflow-hidden rounded-md bg-muted/40">
                {product.badge && (
                  <span className="absolute left-3 top-3 z-10 rounded bg-deal px-2 py-1 text-xs font-bold text-primary-foreground">
                    {product.badge}
                  </span>
                )}
                <img
                  src={activeImg}
                  alt={product.title}
                  className="aspect-square w-full object-contain p-6"
                />
              </div>
            </div>
          </section>

          {/* Info */}
          <section className="md:col-span-4">
            {product.brand && (
              <a href="#" className="text-xs text-link hover:underline">
                Visit the {product.brand} Store
              </a>
            )}
            <h1 className="mt-1 text-2xl font-extrabold leading-tight text-foreground md:text-3xl">
              {product.title}
            </h1>

            <div className="mt-2 flex items-center gap-2">
              <div className="flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < Math.round(product.rating)
                        ? "fill-rating text-rating"
                        : "text-muted-foreground/30"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-foreground">
                {product.rating.toFixed(1)}
              </span>
              <a href="#reviews" className="text-sm text-link hover:underline">
                {product.reviews.toLocaleString()} ratings
              </a>
            </div>

            <hr className="my-3 border-border" />

            <div className="flex items-baseline gap-3">
              {product.oldPrice && (
                <span className="text-sm font-semibold text-deal">-{discount}%</span>
              )}
              <div className="flex items-baseline">
                <span className="text-sm text-foreground">$</span>
                <span className="text-3xl font-bold text-foreground">
                  {Math.floor(product.price)}
                  <span className="align-top text-base">
                    {(product.price % 1).toFixed(2).slice(1)}
                  </span>
                </span>
              </div>
            </div>
            {product.oldPrice && (
              <div className="mt-1 text-xs text-muted-foreground">
                List Price: <span className="line-through">${product.oldPrice.toFixed(2)}</span>
              </div>
            )}

            {product.prime && (
              <div className="mt-2 text-sm">
                <span className="font-bold text-link">prime</span>
                <span className="ml-1 text-muted-foreground">FREE delivery within 2 days</span>
              </div>
            )}

            {product.description && (
              <>
                <h2 className="mt-5 text-base font-bold text-foreground">About this item</h2>
                <p className="mt-1 text-sm text-muted-foreground">{product.description}</p>
              </>
            )}

            {product.features && product.features.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-foreground">
                {product.features.map((f: string) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
          </section>

          {/* Buy box */}
          <aside className="md:col-span-3">
            <div className="rounded-md border border-border p-4">
              <div className="flex items-baseline gap-1">
                <span className="text-sm text-foreground">$</span>
                <span className="text-2xl font-bold text-foreground">
                  {product.price.toFixed(2)}
                </span>
              </div>

              <p
                className={`mt-2 text-sm font-bold ${
                  inStock ? "text-[oklch(0.55_0.18_145)]" : "text-destructive"
                }`}
              >
                {inStock ? "In Stock" : "Out of Stock"}
              </p>

              {/* Qty */}
              <div className="mt-3">
                <label className="mb-1 block text-xs font-semibold text-foreground">Quantity</label>
                <div className="inline-flex items-center rounded-full border border-border bg-background">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center hover:bg-muted"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 px-2 text-center text-sm font-semibold">{qty}</span>
                  <button
                    onClick={() => setQty((q) => q + 1)}
                    className="flex h-8 w-8 items-center justify-center hover:bg-muted"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={!inStock}
                className="mt-4 w-full rounded-full bg-[image:var(--gradient-cta)] py-2 text-sm font-bold text-accent-foreground transition-[var(--transition-smooth)] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add to Cart
              </button>
              <button
                onClick={handleBuyNow}
                disabled={!inStock}
                className="mt-2 w-full rounded-full bg-deal py-2 text-sm font-bold text-primary-foreground hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Buy Now
              </button>

              <button
                onClick={() => {
                  const added = toggle(product);
                  toast.success(added ? "Added to wishlist" : "Removed from wishlist");
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs text-link hover:underline"
              >
                <Heart className={`h-3.5 w-3.5 ${has(product.id) ? "fill-deal text-deal" : ""}`} />
                {has(product.id) ? "Saved to Wish List" : "Add to Wish List"}
              </button>

              <hr className="my-4 border-border" />

              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Truck className="h-4 w-4 text-foreground" />
                  <span>Fast & free delivery on Prime orders.</span>
                </li>
                <li className="flex items-start gap-2">
                  <RotateCcw className="h-4 w-4 text-foreground" />
                  <span>30-day easy returns.</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-foreground" />
                  <span>Secure checkout & buyer protection.</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Reviews */}
        <ProductReviews
          productId={product.id}
          baseRating={product.rating}
          baseCount={product.reviews}
        />

        {/* Related */}
        <section className="mt-8 rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-4 text-2xl font-extrabold text-foreground">Customers also viewed</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </main>

      <div className="mx-auto max-w-[1500px] px-2 md:px-4">
        <RecentlyViewed excludeId={product.id} />
      </div>
      <SiteFooter />
    </div>
  );
}
