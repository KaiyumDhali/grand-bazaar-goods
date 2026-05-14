import { Link } from "@tanstack/react-router";
import { Search, ShoppingCart, MapPin, ChevronDown, Menu, Heart } from "lucide-react";
import { navCategories } from "@/data/mock";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

export function SiteHeader() {
  const { totalCount } = useCart();
  const { count: wishCount } = useWishlist();
  return (
    <header className="sticky top-0 z-50 shadow-md">
      {/* Top bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-2 py-2 md:gap-4 md:px-4">
          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center rounded border border-transparent px-2 py-1 hover:border-primary-foreground">
            <span className="text-xl font-extrabold tracking-tight md:text-2xl">
              shop<span className="text-accent">io</span>
            </span>
            <span className="ml-0.5 text-xs">.bd</span>
          </Link>

          {/* Deliver to */}
          <button className="hidden shrink-0 items-center gap-1 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground lg:flex">
            <MapPin className="h-4 w-4" />
            <div className="leading-tight">
              <div className="text-[11px] text-primary-foreground/70">Deliver to</div>
              <div className="text-sm font-bold">Dhaka 1207</div>
            </div>
          </button>

          {/* Search */}
          <div className="flex h-10 flex-1 overflow-hidden rounded-md ring-accent focus-within:ring-2">
            <button className="hidden items-center gap-1 bg-muted px-3 text-xs text-foreground hover:bg-muted/80 sm:flex">
              All <ChevronDown className="h-3 w-3" />
            </button>
            <input
              type="text"
              placeholder="Search shopio.bd"
              className="min-w-0 flex-1 bg-background px-3 text-sm text-foreground outline-none"
            />
            <button className="flex items-center justify-center bg-accent px-3 text-accent-foreground hover:brightness-95 md:px-4">
              <Search className="h-5 w-5" />
            </button>
          </div>

          {/* Account */}
          <button className="hidden shrink-0 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground md:block">
            <div className="text-[11px] leading-tight">Hello, sign in</div>
            <div className="flex items-center text-sm font-bold leading-tight">
              Account & Lists <ChevronDown className="ml-0.5 h-3 w-3" />
            </div>
          </button>

          {/* Orders */}
          <button className="hidden shrink-0 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground lg:block">
            <div className="text-[11px] leading-tight">Returns</div>
            <div className="text-sm font-bold leading-tight">& Orders</div>
          </button>

          {/* Wishlist */}
          <Link to="/wishlist" className="hidden shrink-0 items-end rounded border border-transparent px-2 py-1 hover:border-primary-foreground sm:flex">
            <div className="relative">
              <Heart className="h-6 w-6" />
              {wishCount > 0 && (
                <span className="absolute -top-1 left-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-accent-foreground">
                  {wishCount}
                </span>
              )}
            </div>
            <span className="ml-1 hidden text-sm font-bold lg:inline">List</span>
          </Link>

          {/* Cart */}
          <Link to="/cart" className="flex shrink-0 items-end rounded border border-transparent px-2 py-1 hover:border-primary-foreground">
            <div className="relative">
              <ShoppingCart className="h-7 w-7" />
              <span className="absolute -top-1 left-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-accent-foreground">
                {totalCount}
              </span>
            </div>
            <span className="ml-1 hidden text-sm font-bold md:inline">Cart</span>
          </Link>
        </div>
      </div>

      {/* Categories nav */}
      <div className="bg-secondary text-secondary-foreground">
        <div className="mx-auto flex max-w-[1500px] items-center gap-1 overflow-x-auto px-2 py-1 text-sm md:px-4">
          <button className="flex shrink-0 items-center gap-1 rounded border border-transparent px-2 py-1 font-bold hover:border-secondary-foreground">
            <Menu className="h-4 w-4" /> All
          </button>
          {navCategories.slice(1).map((c) => {
            const slugMap: Record<string, string> = {
              "Electronics": "electronics",
              "Computers": "computers",
              "Fashion": "fashion",
            };
            const slug = slugMap[c];
            return slug ? (
              <Link
                key={c}
                to="/category/$slug"
                params={{ slug }}
                className="shrink-0 rounded border border-transparent px-2 py-1 hover:border-secondary-foreground"
              >
                {c}
              </Link>
            ) : (
              <button
                key={c}
                className="shrink-0 rounded border border-transparent px-2 py-1 hover:border-secondary-foreground"
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
