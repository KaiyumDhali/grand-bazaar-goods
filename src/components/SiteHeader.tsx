import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search, ShoppingCart, MapPin, ChevronDown, Menu, Heart, X } from "lucide-react";
import { navCategories } from "@/data/nav";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { useCategories, useProducts } from "@/lib/queries";

const slugMap: Record<string, string> = {
  Electronics: "electronics",
  Computers: "computers",
  Fashion: "fashion",
  Audio: "audio",
  Wearables: "wearables",
  Home: "home",
};

export function SiteHeader() {
  const { totalCount } = useCart();
  const { count: wishCount } = useWishlist();
  const { user, isAdmin, logout } = useAuth();
  const { data: categories = [] } = useCategories();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const { data: hoverPage } = useProducts(
    { category: hoveredSlug ?? undefined, perPage: 4 },
    megaOpen && Boolean(hoveredSlug),
  );

  const openMega = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setMegaOpen(true);
    setHoveredSlug((s) => s ?? categories[0]?.href.split("/").pop() ?? null);
  };
  const scheduleCloseMega = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setMegaOpen(false);
      setHoveredSlug(null);
    }, 180);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate({ to: "/search", search: { q, sort: "relevance" } });
  };

  return (
    <header className="sticky top-0 z-50 shadow-md">
      {/* Top bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-2 py-2 md:gap-4 md:px-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center rounded border border-transparent px-2 py-1 hover:border-primary-foreground"
          >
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
          <form
            onSubmit={submitSearch}
            className="flex h-10 flex-1 overflow-hidden rounded-md ring-accent focus-within:ring-2"
          >
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="hidden items-center gap-1 bg-muted px-3 text-xs text-foreground hover:bg-muted/80 sm:flex"
            >
              All <ChevronDown className="h-3 w-3" />
            </button>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search shopio.bd"
              aria-label="Search products"
              className="min-w-0 flex-1 bg-background px-3 text-sm text-foreground outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex items-center justify-center bg-accent px-3 text-accent-foreground hover:brightness-95 md:px-4"
            >
              <Search className="h-5 w-5" />
            </button>
          </form>

          {/* Account */}
          <Link
            to={user ? "/account" : "/login"}
            className="hidden shrink-0 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground md:block"
          >
            <div className="max-w-[9rem] truncate text-[11px] leading-tight">
              Hello, {user ? user.name.split(" ")[0] : "sign in"}
            </div>
            <div className="flex items-center text-sm font-bold leading-tight">
              Account & Lists <ChevronDown className="ml-0.5 h-3 w-3" />
            </div>
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className="hidden shrink-0 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground lg:block"
            >
              <div className="text-[11px] leading-tight">Store</div>
              <div className="text-sm font-bold leading-tight">Admin</div>
            </Link>
          )}

          {user && (
            <button
              type="button"
              onClick={() => void logout()}
              className="hidden shrink-0 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground lg:block"
            >
              <div className="text-[11px] leading-tight">Not you?</div>
              <div className="text-sm font-bold leading-tight">Sign out</div>
            </button>
          )}

          {/* Orders */}
          <Link
            to="/orders"
            className="hidden shrink-0 rounded border border-transparent px-2 py-1 text-left hover:border-primary-foreground lg:block"
          >
            <div className="text-[11px] leading-tight">Returns</div>
            <div className="text-sm font-bold leading-tight">& Orders</div>
          </Link>

          {/* Wishlist */}
          <Link
            to="/wishlist"
            className="hidden shrink-0 items-end rounded border border-transparent px-2 py-1 hover:border-primary-foreground sm:flex"
          >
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
          <Link
            to="/cart"
            className="flex shrink-0 items-end rounded border border-transparent px-2 py-1 hover:border-primary-foreground"
          >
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
          <button
            onClick={() => {
              if (typeof window !== "undefined" && window.innerWidth < 768) setMenuOpen(true);
            }}
            onMouseEnter={openMega}
            onMouseLeave={scheduleCloseMega}
            className="flex shrink-0 items-center gap-1 rounded border border-transparent px-2 py-1 font-bold hover:border-secondary-foreground"
          >
            <Menu className="h-4 w-4" /> All
          </button>
          {navCategories.slice(1).map((c) => {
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
              <Link
                key={c}
                to={c === "Today's Deals" ? "/deals" : "/search"}
                search={c === "Today's Deals" ? undefined : { q: c, sort: "relevance" }}
                className="shrink-0 rounded border border-transparent px-2 py-1 hover:border-secondary-foreground"
              >
                {c}
              </Link>
            );
          })}
        </div>
      </div>

      {/* All-categories hover mega menu (desktop) */}
      {megaOpen && (
        <div
          className="absolute left-0 top-full z-40 hidden shadow-2xl md:block"
          onMouseEnter={openMega}
          onMouseLeave={scheduleCloseMega}
        >
          <div className="flex overflow-hidden rounded-b-md border border-border bg-card">
            <ul className="w-64 shrink-0 border-r border-border py-2 text-sm">
              {categories.map((c) => {
                const slug = c.href.split("/").pop()!;
                const active = hoveredSlug === slug;
                return (
                  <li key={c.href} onMouseEnter={() => setHoveredSlug(slug)}>
                    <Link
                      to="/category/$slug"
                      params={{ slug }}
                      className={`flex items-center justify-between px-4 py-2 font-medium text-foreground transition-colors ${
                        active ? "bg-muted text-foreground" : "hover:bg-muted/60"
                      }`}
                    >
                      {c.name}
                      <ChevronDown className="h-3 w-3 -rotate-90 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
              <li className="my-2 border-t border-border" />
              {[
                { to: "/deals", label: "Today's Deals" },
                { to: "/orders", label: "Your Orders" },
                { to: "/wishlist", label: "Your Wishlist" },
                { to: "/account", label: "Your Account" },
                { to: "/help", label: "Help Center" },
                { to: "/about", label: "About Us" },
                { to: "/contact", label: "Contact Us" },
              ].map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="block px-4 py-1.5 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="w-[24rem] p-4">
              {(() => {
                const cat = categories.find((c) => c.slug === hoveredSlug);
                const items = hoverPage?.data ?? [];
                if (!cat) return null;
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                        {cat.name}
                      </h3>
                      <Link
                        to="/category/$slug"
                        params={{ slug: hoveredSlug! }}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Shop all →
                      </Link>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {items.map((p) => (
                        <Link
                          key={p.id}
                          to="/product/$productId"
                          params={{ productId: p.id }}
                          className="group flex gap-2 rounded-md p-1 hover:bg-muted/60"
                        >
                          <img
                            src={p.image}
                            alt={p.title}
                            className="h-16 w-16 shrink-0 rounded object-cover"
                          />
                          <div className="min-w-0">
                            <div className="line-clamp-2 text-xs font-medium text-foreground group-hover:text-primary">
                              {p.title}
                            </div>
                            <div className="mt-1 text-xs font-bold text-foreground">
                              ${p.price.toFixed(2)}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* All menu drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-foreground/50" onClick={() => setMenuOpen(false)}>
          <nav
            onClick={(e) => e.stopPropagation()}
            className="h-full w-72 max-w-[85vw] overflow-y-auto bg-card shadow-xl"
          >
            <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
              <span className="text-lg font-bold">Shop by category</span>
              <button aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="p-2 text-sm">
              {categories.map((c) => (
                <li key={c.href}>
                  <Link
                    to="/category/$slug"
                    params={{ slug: c.href.split("/").pop()! }}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded px-3 py-2 font-medium text-foreground hover:bg-muted"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
              <li className="my-2 border-t border-border" />
              {[
                { to: "/deals", label: "Today's Deals" },
                { to: "/orders", label: "Your Orders" },
                { to: "/wishlist", label: "Your Wishlist" },
                { to: "/account", label: "Your Account" },
                { to: "/help", label: "Customer Service" },
                ...(user ? [] : [{ to: "/login", label: "Sign in" }]),
                ...(isAdmin ? [{ to: "/admin", label: "Admin panel" }] : []),
              ].map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded px-3 py-2 font-medium text-foreground hover:bg-muted"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
