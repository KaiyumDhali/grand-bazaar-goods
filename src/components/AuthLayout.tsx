import { Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
        <Link
          to="/"
          className="mb-4 block text-center text-3xl font-extrabold tracking-tight text-foreground"
        >
          shop<span className="text-accent">io</span>
          <span className="text-xs">.bd</span>
        </Link>
        <div className="rounded-md bg-card p-6 shadow-[var(--shadow-card)]">
          <h1 className="text-2xl font-extrabold text-foreground">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-5">{children}</div>
        </div>
        {footer && <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>}
      </main>
      <SiteFooter />
    </div>
  );
}

export function TextField({
  label,
  error,
  className = "",
  ...props
}: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-foreground">{label}</span>
      <input
        {...props}
        className={`w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent ${
          error ? "border-destructive" : "border-border"
        }`}
      />
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-full bg-[image:var(--gradient-cta)] py-2.5 text-sm font-bold text-accent-foreground transition hover:brightness-95 disabled:opacity-60"
    >
      {busy ? "Please wait..." : children}
    </button>
  );
}

/** Only follow redirects that stay on this site. */
export function safeRedirect(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/";
}
