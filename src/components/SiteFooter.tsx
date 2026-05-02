const cols = [
  { title: "Get to Know Us", links: ["About shopio.bd", "Careers", "Press Releases", "Sustainability"] },
  { title: "Make Money with Us", links: ["Sell on shopio.bd", "Become an Affiliate", "Advertise Your Products", "Self-Publish"] },
  { title: "Payment Products", links: ["Business Card", "Shop with Points", "Reload Your Balance", "Currency Converter"] },
  { title: "Let Us Help You", links: ["Your Account", "Your Orders", "Shipping Rates & Policies", "Returns & Replacements", "Help"] },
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
                  <li key={l}>
                    <a href="#" className="hover:underline">{l}</a>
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
