import { errorMessage } from "@/lib/api";

export function GridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-72 animate-pulse rounded-md bg-muted/60" />
      ))}
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/5 p-6 text-center"
    >
      <p className="text-sm font-semibold text-destructive">
        {errorMessage(error, "Could not load data.")}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold hover:bg-muted"
        >
          Try again
        </button>
      )}
    </div>
  );
}
