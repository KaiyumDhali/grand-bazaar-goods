import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const money = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent";

export function Panel({
  title,
  actions,
  children,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-md bg-card p-4 shadow-[var(--shadow-card)]">
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-bold text-foreground">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-foreground">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}

const badgeTones: Record<string, string> = {
  Processing: "bg-amber-100 text-amber-900",
  Shipped: "bg-blue-100 text-blue-900",
  Delivered: "bg-green-100 text-green-900",
  Cancelled: "bg-red-100 text-red-900",
  pending: "bg-amber-100 text-amber-900",
  paid: "bg-green-100 text-green-900",
  failed: "bg-red-100 text-red-900",
  refunded: "bg-slate-200 text-slate-900",
  new: "bg-amber-100 text-amber-900",
  read: "bg-blue-100 text-blue-900",
  resolved: "bg-green-100 text-green-900",
  active: "bg-green-100 text-green-900",
  inactive: "bg-slate-200 text-slate-900",
};

export function Badge({ value }: { value: string }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${badgeTones[value] ?? "bg-muted text-foreground"}`}
    >
      {value}
    </span>
  );
}

export function Pager({
  page,
  last,
  onChange,
}: {
  page: number;
  last: number;
  onChange: (p: number) => void;
}) {
  if (last <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-sm">
      <button
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="rounded border border-border px-3 py-1 hover:bg-muted disabled:opacity-40"
      >
        Prev
      </button>
      <span className="text-muted-foreground">
        Page {page} of {last}
      </span>
      <button
        disabled={page >= last}
        onClick={() => onChange(page + 1)}
        className="rounded border border-border px-3 py-1 hover:bg-muted disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function PrimaryButton({
  children,
  busy,
  type = "button",
  onClick,
}: {
  children: ReactNode;
  busy?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={busy}
      className="rounded-full bg-[image:var(--gradient-cta)] px-4 py-1.5 text-sm font-bold text-accent-foreground hover:brightness-95 disabled:opacity-60"
    >
      {busy ? "Please wait..." : children}
    </button>
  );
}

export function EmptyRow({ cols, text = "Nothing here yet." }: { cols: number; text?: string }) {
  return (
    <tr>
      <td colSpan={cols} className="py-8 text-center text-sm text-muted-foreground">
        {text}
      </td>
    </tr>
  );
}

export const thCls =
  "px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const tdCls = "px-2 py-2 align-middle text-sm";
