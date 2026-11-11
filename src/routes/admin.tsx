import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useAuth } from "@/context/AuthContext";
import { DashboardTab } from "@/components/admin/DashboardTab";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { ProductsTab } from "@/components/admin/ProductsTab";
import { CategoriesTab } from "@/components/admin/CategoriesTab";
import { CouponsTab } from "@/components/admin/CouponsTab";
import { CustomersTab, MessagesTab, ReviewsTab } from "@/components/admin/PeopleTabs";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin — Shopio.bd" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});

const TABS = [
  { id: "dashboard", label: "Dashboard", view: DashboardTab },
  { id: "orders", label: "Orders", view: OrdersTab },
  { id: "products", label: "Products", view: ProductsTab },
  { id: "categories", label: "Categories", view: CategoriesTab },
  { id: "coupons", label: "Coupons", view: CouponsTab },
  { id: "messages", label: "Messages", view: MessagesTab },
  { id: "reviews", label: "Reviews", view: ReviewsTab },
  { id: "customers", label: "Customers", view: CustomersTab },
] as const;

type TabId = (typeof TABS)[number]["id"];

function AdminPage() {
  const { user, ready, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>("dashboard");

  useEffect(() => {
    if (ready && !user) void navigate({ to: "/login", search: { redirect: "/admin" } });
  }, [ready, user, navigate]);

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-2 pb-12 pt-4 md:px-4">{children}</main>
      <SiteFooter />
    </div>
  );

  if (!user)
    return shell(
      <p className="py-16 text-center text-sm text-muted-foreground">Checking your session...</p>,
    );

  if (!isAdmin) {
    return shell(
      <div className="mx-auto max-w-md rounded-md bg-card p-8 text-center shadow-[var(--shadow-card)]">
        <h1 className="text-xl font-extrabold text-foreground">Admin access only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account does not have permission to manage this store.
        </p>
        <Link to="/" className="mt-4 inline-block text-sm text-link hover:underline">
          Back to the store
        </Link>
      </div>,
    );
  }

  const Active = TABS.find((t) => t.id === tab)?.view ?? DashboardTab;

  return shell(
    <>
      <h1 className="mb-3 text-2xl font-extrabold text-foreground">Store admin</h1>
      <nav aria-label="Admin sections" className="mb-4 flex flex-wrap gap-1 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`rounded-t px-4 py-2 text-sm font-semibold transition ${
              tab === t.id
                ? "bg-card text-foreground shadow-[var(--shadow-card)]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <Active />
    </>,
  );
}
