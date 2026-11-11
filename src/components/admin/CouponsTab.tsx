import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoadError } from "@/components/QueryStatus";
import { ApiError, api, errorMessage, type CouponInput } from "@/lib/api";
import type { Coupon } from "@/lib/types";
import { Badge, EmptyRow, Field, Modal, Panel, PrimaryButton, inputCls, tdCls, thCls } from "./ui";

/** ISO string from the API -> value for <input type="datetime-local"> (kept in the shop's own timezone). */
const toLocalInput = (iso?: string | null) => (iso ? iso.slice(0, 16) : "");

function describe(c: Coupon) {
  if (c.type === "percent") return `${c.value}% off`;
  if (c.type === "fixed") return `$${c.value} off`;
  return "Free shipping";
}

export function CouponsTab() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "coupons"], queryFn: api.admin.coupons });
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "coupons"] });
    void qc.invalidateQueries({ queryKey: ["coupons"] });
  };

  const remove = useMutation({
    mutationFn: (id: number) => api.admin.deleteCoupon(id),
    onSuccess: () => {
      refresh();
      toast.success("Coupon deleted");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Panel
      title="Coupons"
      actions={<PrimaryButton onClick={() => setEditing("new")}>+ New coupon</PrimaryButton>}
    >
      {q.isError ? (
        <LoadError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Code</th>
                <th className={thCls}>Offer</th>
                <th className={thCls}>Min. subtotal</th>
                <th className={thCls}>Used</th>
                <th className={thCls}>Expires</th>
                <th className={thCls}>Status</th>
                <th className={thCls} />
              </tr>
            </thead>
            <tbody>
              {(q.data ?? []).length === 0 && (
                <EmptyRow cols={7} text={q.isLoading ? "Loading..." : "No coupons yet."} />
              )}
              {(q.data ?? []).map((c) => (
                <tr key={c.code} className="border-t border-border">
                  <td className={`${tdCls} font-mono font-semibold`}>{c.code}</td>
                  <td className={tdCls}>
                    {describe(c)}
                    <p className="text-xs text-muted-foreground">{c.label}</p>
                  </td>
                  <td className={tdCls}>${c.minSubtotal}</td>
                  <td className={tdCls}>
                    {c.usedCount}
                    {c.maxUses ? ` / ${c.maxUses}` : ""}
                  </td>
                  <td className={tdCls}>
                    {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : "Never"}
                  </td>
                  <td className={tdCls}>
                    <Badge value={c.isActive ? "active" : "inactive"} />
                  </td>
                  <td className={`${tdCls} whitespace-nowrap text-right`}>
                    <button
                      onClick={() => setEditing(c)}
                      className="mr-3 text-xs text-link hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (c.id !== undefined && confirm(`Delete coupon ${c.code}?`))
                          remove.mutate(c.id);
                      }}
                      className="text-xs text-destructive hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CouponForm
          key={editing === "new" ? "new" : editing.code}
          coupon={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}
    </Panel>
  );
}

function CouponForm({
  coupon,
  onClose,
  onSaved,
}: {
  coupon: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [code, setCode] = useState(coupon?.code ?? "");
  const [label, setLabel] = useState(coupon?.label ?? "");
  const [type, setType] = useState<Coupon["type"]>(coupon?.type ?? "percent");
  const [value, setValue] = useState(String(coupon?.value ?? ""));
  const [minSubtotal, setMinSubtotal] = useState(String(coupon?.minSubtotal ?? 0));
  const [maxUses, setMaxUses] = useState(coupon?.maxUses ? String(coupon.maxUses) : "");
  const [startsAt, setStartsAt] = useState(toLocalInput(coupon?.startsAt));
  const [expiresAt, setExpiresAt] = useState(toLocalInput(coupon?.expiresAt));
  const [isActive, setIsActive] = useState(coupon?.isActive ?? true);
  const [isPublic, setIsPublic] = useState(coupon?.isPublic ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body: CouponInput = {
      code: code.trim().toUpperCase(),
      label: label.trim(),
      type,
      value: type === "freeship" ? 0 : Number(value),
      minSubtotal: Number(minSubtotal) || 0,
      maxUses: maxUses.trim() ? Math.floor(Number(maxUses)) : null,
      startsAt: startsAt || null,
      expiresAt: expiresAt || null,
      isActive,
      isPublic,
    };
    try {
      if (coupon?.id !== undefined) await api.admin.updateCoupon(coupon.id, body);
      else await api.admin.createCoupon(body);
      toast.success("Coupon saved");
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) next[k] = v[0];
        setErrors(next);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title={coupon ? `Edit ${coupon.code}` : "New coupon"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Code (A-Z, 0-9, - _)" error={errors.code}>
          <input
            className={`${inputCls} uppercase`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </Field>
        <Field label="Label shown to shoppers" error={errors.label}>
          <input
            className={inputCls}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="10% off your order"
            required
          />
        </Field>
        <Field label="Type" error={errors.type}>
          <select
            className={inputCls}
            value={type}
            onChange={(e) => setType(e.target.value as Coupon["type"])}
          >
            <option value="percent">Percent off</option>
            <option value="fixed">Fixed amount off</option>
            <option value="freeship">Free shipping</option>
          </select>
        </Field>
        <Field label={type === "percent" ? "Percent (0-100)" : "Amount ($)"} error={errors.value}>
          <input
            className={inputCls}
            type="number"
            min="0"
            step="0.01"
            disabled={type === "freeship"}
            value={type === "freeship" ? "0" : value}
            onChange={(e) => setValue(e.target.value)}
            required={type !== "freeship"}
          />
        </Field>
        <Field label="Minimum subtotal ($)" error={errors.minSubtotal}>
          <input
            className={inputCls}
            type="number"
            min="0"
            step="0.01"
            value={minSubtotal}
            onChange={(e) => setMinSubtotal(e.target.value)}
          />
        </Field>
        <Field label="Max uses (blank = unlimited)" error={errors.maxUses}>
          <input
            className={inputCls}
            type="number"
            min="1"
            step="1"
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
          />
        </Field>
        <Field label="Starts at" error={errors.startsAt}>
          <input
            className={inputCls}
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </Field>
        <Field label="Expires at" error={errors.expiresAt}>
          <input
            className={inputCls}
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />{" "}
          Active
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
          />{" "}
          Show in public "Try:" list
        </label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-1.5 text-sm hover:bg-muted"
          >
            Cancel
          </button>
          <PrimaryButton type="submit" busy={busy}>
            Save coupon
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
