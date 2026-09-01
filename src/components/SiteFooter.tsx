import { Link } from "@tanstack/react-router";

type FooterLink = { label: string; to: string };

const cols: { title: string; links: FooterLink[] }[] = [
  {
    title: "Get to Know Us",
    links: [
      { label: "About shopio.bd", to: "/about" },
      { label: "Careers", to: "/about" },
      { label: "Press Releases", to: "/about" },
      { label: "Contact Us", to: "/contact" },
    ],
  },
  {
    title: "Make Money with Us",
    links: [
      { label: "Sell on shopio.bd", to: "/contact" },
      { label: "Become an Affiliate", to: "/contact" },
      { label: "Advertise Your Products", to: "/contact" },
      { label: "Today's Deals", to: "/deals" },
    ],
  },
  {
    title: "Shop & Save",
    links: [
      { label: "Today's Deals", to: "/deals" },
      { label: "Your Wishlist", to: "/wishlist" },
      { label: "Your Cart", to: "/cart" },
      { label: "Browse Electronics", to: "/category/electronics" },
    ],
  },
  {
    title: "Let Us Help You",
    links: [
      { label: "Your Account", to: "/account" },
      { label: "Your Orders", to: "/orders" },
      { label: "Shipping & Returns", to: "/help" },
      { label: "Help Center", to: "/help" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-12">
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="block w-full bg-secondary py-3 text-sm font-medium text-secondary-foreground hover:brightness-110"
      >
        Back to top
      </button>

      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-[1500px] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {cols.map((c) => (
            <div key={c.title}>
              <h4 className="mb-3 text-base font-bold">{c.title}</h4>
              <ul className="space-y-2 text-sm text-primary-foreground/80">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-primary-foreground/10 py-6 text-center text-xs text-primary-foreground/70">
          <div className="mb-2 text-lg font-extrabold tracking-tight text-primary-foreground">
            shop<span className="text-accent">io</span>.bd
          </div>
          © 2026 Shopio.bd, Inc. or its affiliates · Conditions of Use · Privacy Notice
        </div>
      </div>
    </footer>
  );
}
