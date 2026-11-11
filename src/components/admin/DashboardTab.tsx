import { useQuery } from "@tanstack/react-query";
import { LoadError } from "@/components/QueryStatus";
import { api } from "@/lib/api";
import { Badge, Panel, money, tdCls, thCls } from "./ui";

export function DashboardTab() {
  const q = useQuery({ queryKey: ["admin", "dashboard"], queryFn: api.admin.dashboard });

  if (q.isError) return <LoadError error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data)
    return <div className="h-48 animate-pulse rounded-md bg-muted/60" aria-busy="true" />;

  const d = q.data;
  const tiles = [
    { label: "Revenue", value: money(d.totals.revenue) },
    { label: "Orders", value: d.totals.orders.toLocaleString() },
    { label: "Customers", value: d.totals.customers.toLocaleString() },
    { label: "Products", value: d.totals.products.toLocaleString() },
    { label: "New messages", value: d.totals.unreadMessages.toLocaleString() },
  ];
  const maxRevenue = Math.max(1, ...d.salesLast30Days.map((s) => s.revenue));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t.label}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-foreground">{t.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel title="Revenue, last 30 days">
            {d.salesLast30Days.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales yet.</p>
            ) : (
              <div
                className="flex h-40 items-end gap-1"
                role="img"
                aria-label="Daily revenue bar chart"
              >
                {d.salesLast30Days.map((s) => (
                  <div
                    key={s.day}
                    title={`${s.day}: ${money(s.revenue)} (${s.orders} orders)`}
                    className="min-h-[2px] flex-1 rounded-t bg-accent"
                    style={{ height: `${Math.max(2, (s.revenue / maxRevenue) * 100)}%` }}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
        <Panel title="Orders by status">
          <ul className="space-y-2 text-sm">
            {Object.entries(d.ordersByStatus).map(([status, n]) => (
              <li key={status} className="flex items-center justify-between">
                <Badge value={status} />
                <span className="font-semibold">{n}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Low stock">
          {d.lowStock.length === 0 ? (
            <p className="text-sm text-muted-foreground">Every product is well stocked.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {d.lowStock.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-1.5">
                  <span className="line-clamp-1">{p.title}</span>
                  <span
                    className={`font-bold ${p.stock === 0 ? "text-destructive" : "text-foreground"}`}
                  >
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent orders">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Order</th>
                  <th className={thCls}>Customer</th>
                  <th className={thCls}>Total</th>
                  <th className={thCls}>Status</th>
                </tr>
              </thead>
              <tbody>
                {d.recentOrders.map((o) => (
                  <tr key={o.id} className="border-t border-border">
                    <td className={tdCls}>{o.id}</td>
                    <td className={tdCls}>{o.shippingAddress.fullName}</td>
                    <td className={tdCls}>{money(o.total)}</td>
                    <td className={tdCls}>
                      <Badge value={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
