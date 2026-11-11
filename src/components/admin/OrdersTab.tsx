import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoadError } from "@/components/QueryStatus";
import { api, errorMessage } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";
import { Badge, EmptyRow, Pager, Panel, inputCls, money, tdCls, thCls } from "./ui";

const STATUSES: OrderStatus[] = ["Processing", "Shipped", "Delivered", "Cancelled"];
const PAYMENT = ["pending", "paid", "failed", "refunded"] as const;
const RANK: Record<string, number> = { Processing: 0, Shipped: 1, Delivered: 2 };

/** Statuses an order may move to (forward only; cancel allowed until delivered). */
function allowedStatuses(o: Order): OrderStatus[] {
  if (o.status === "Cancelled") return ["Cancelled"];
  return STATUSES.filter((s) => {
    if (s === o.status) return true;
    if (s === "Cancelled") return o.status !== "Delivered";
    return RANK[s] > RANK[o.status];
  });
}

export function OrdersTab() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);

  const params = { status: status || undefined, q: search.trim() || undefined, page };
  const q = useQuery({
    queryKey: ["admin", "orders", params],
    queryFn: () => api.admin.orders(params),
    placeholderData: keepPreviousData,
  });

  const update = useMutation({
    mutationFn: (v: { dbId: number; status?: string; paymentStatus?: string }) =>
      api.admin.updateOrder(v.dbId, { status: v.status, paymentStatus: v.paymentStatus }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Order updated");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const orders = q.data?.data ?? [];

  return (
    <Panel
      title="Orders"
      actions={
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Order no, name, email, phone"
            className={`${inputCls} w-56`}
            aria-label="Search orders"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${inputCls} w-36`}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      }
    >
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Order</th>
                <th className={thCls}>Date</th>
                <th className={thCls}>Customer</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Payment</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <EmptyRow cols={6} text={q.isLoading ? "Loading..." : "No orders found."} />
              )}
              {orders.map((o) => (
                <OrderRows
                  key={o.id}
                  order={o}
                  expanded={open === o.id}
                  onToggle={() => setOpen(open === o.id ? null : o.id)}
                  busy={update.isPending}
                  onChange={(v) => o.dbId !== undefined && update.mutate({ dbId: o.dbId, ...v })}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} last={q.data?.meta.last_page ?? 1} onChange={setPage} />
    </Panel>
  );
}

function OrderRows({
  order: o,
  expanded,
  onToggle,
  busy,
  onChange,
}: {
  order: Order;
  expanded: boolean;
  onToggle: () => void;
  busy: boolean;
  onChange: (v: { status?: string; paymentStatus?: string }) => void;
}) {
  return (
    <>
      <tr className="cursor-pointer border-t border-border hover:bg-muted/40" onClick={onToggle}>
        <td className={`${tdCls} font-semibold`}>{o.id}</td>
        <td className={tdCls}>{new Date(o.createdAt).toLocaleDateString()}</td>
        <td className={tdCls}>{o.shippingAddress.fullName}</td>
        <td className={tdCls}>{money(o.total)}</td>
        <td className={tdCls}>
          <Badge value={o.paymentStatus} />
        </td>
        <td className={tdCls}>
          <Badge value={o.status} />
        </td>
      </tr>
      {expanded && (
        <tr className="bg-muted/20">
          <td colSpan={6} className="p-3">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <h3 className="mb-1 text-xs font-bold uppercase text-muted-foreground">Items</h3>
                <ul className="space-y-1 text-sm">
                  {o.items.map((i, idx) => (
                    <li key={`${i.id}-${idx}`}>
                      {i.quantity} × {i.title}{" "}
                      <span className="text-muted-foreground">({money(i.price)})</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">
                  Subtotal {money(o.subtotal)} · Discount {money(o.discount)}
                  {o.couponCode ? ` (${o.couponCode})` : ""} · Shipping {money(o.shipping)} · Tax{" "}
                  {money(o.tax)}
                </p>
                <p className="text-xs text-muted-foreground">Paid by: {o.paymentMethod}</p>
              </div>
              <div className="text-sm">
                <h3 className="mb-1 text-xs font-bold uppercase text-muted-foreground">Ship to</h3>
                {o.shippingAddress.fullName}
                <br />
                {o.shippingAddress.address}, {o.shippingAddress.city} {o.shippingAddress.postalCode}
                <br />
                {o.shippingAddress.country}
                <br />
                {o.shippingAddress.phone} · {o.shippingAddress.email}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Order status
                  <select
                    disabled={busy || o.status === "Cancelled"}
                    value={o.status}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (
                        next === "Cancelled" &&
                        !confirm("Cancel this order? Stock will be returned.")
                      )
                        return;
                      onChange({ status: next });
                    }}
                    className={`${inputCls} mt-1`}
                  >
                    {allowedStatuses(o).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold">
                  Payment status
                  <select
                    disabled={busy}
                    value={o.paymentStatus}
                    onChange={(e) => onChange({ paymentStatus: e.target.value })}
                    className={`${inputCls} mt-1`}
                  >
                    {PAYMENT.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
