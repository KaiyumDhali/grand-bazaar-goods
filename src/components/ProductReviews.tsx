import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useProductReviews } from "@/lib/queries";

const reviewSchema = z.object({
  author: z.string().trim().max(60, { message: "Name must be under 60 characters" }),
  rating: z.number().int().min(1, { message: "Please pick a star rating" }).max(5),
  title: z
    .string()
    .trim()
    .min(1, { message: "Please add a short headline" })
    .max(100, { message: "Headline must be under 100 characters" }),
  body: z
    .string()
    .trim()
    .min(10, { message: "Review must be at least 10 characters" })
    .max(1000, { message: "Review must be under 1000 characters" }),
});

function StarRow({
  value,
  size = 4,
  onChange,
}: {
  value: number;
  size?: number;
  onChange?: (n: number) => void;
}) {
  const [hover, setHover] = useState(0);
  const display = hover || value;
  const sizeCls = size >= 6 ? "h-6 w-6" : size === 5 ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="flex items-center" role={onChange ? "radiogroup" : undefined}>
      {Array.from({ length: 5 }).map((_, i) => {
        const n = i + 1;
        const filled = n <= display;
        const Btn = onChange ? "button" : "span";
        return (
          <Btn
            key={i}
            type={onChange ? "button" : undefined}
            onMouseEnter={onChange ? () => setHover(n) : undefined}
            onMouseLeave={onChange ? () => setHover(0) : undefined}
            onClick={onChange ? () => onChange(n) : undefined}
            aria-label={onChange ? `${n} star${n > 1 ? "s" : ""}` : undefined}
            className={onChange ? "p-0.5" : ""}
          >
            <Star
              className={`${sizeCls} ${
                filled ? "fill-rating text-rating" : "text-muted-foreground/30"
              }`}
            />
          </Btn>
        );
      })}
    </div>
  );
}

export function ProductReviews({
  productId,
  baseRating,
  baseCount,
}: {
  productId: string;
  /** Product-level average (includes ratings that predate the written reviews). */
  baseRating: number;
  baseCount: number;
}) {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useProductReviews(productId, page);
  const reviews = data?.data ?? [];
  const lastPage = data?.meta.last_page ?? 1;

  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const breakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: data?.summary.distribution[String(star)] ?? 0,
  }));
  const maxBd = Math.max(1, ...breakdown.map((b) => b.count));
  const writtenCount = data?.summary.count ?? 0;

  const refreshAfterChange = () => {
    void queryClient.invalidateQueries({ queryKey: ["reviews", productId] });
    void queryClient.invalidateQueries({ queryKey: ["product", productId] });
  };

  const addReview = useMutation({
    mutationFn: (input: { author?: string; rating: number; title: string; body: string }) =>
      api.addReview(productId, input),
    onSuccess: () => {
      setAuthor("");
      setRating(0);
      setTitle("");
      setBody("");
      setPage(1);
      toast.success("Thanks for your review!");
      refreshAfterChange();
    },
    onError: (e) => {
      if (e instanceof ApiError && Object.keys(e.errors).length) {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.errors)) fieldErrors[k] = v[0];
        setErrors(fieldErrors);
      }
      toast.error(errorMessage(e));
    },
  });

  const deleteReview = useMutation({
    mutationFn: (id: string) => api.deleteReview(id),
    onSuccess: () => {
      toast.success("Review removed");
      refreshAfterChange();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = reviewSchema.safeParse({ author, rating, title, body });
    const fieldErrors: Record<string, string> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
    }
    // Signed-in customers post under their account name; guests must type one.
    if (!user && !author.trim()) fieldErrors.author = "Please enter your name";

    if (Object.keys(fieldErrors).length || !result.success) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    addReview.mutate({
      ...(user ? {} : { author: result.data.author }),
      rating: result.data.rating,
      title: result.data.title,
      body: result.data.body,
    });
  };

  return (
    <section
      id="reviews"
      className="mt-8 rounded-md bg-card p-4 shadow-[var(--shadow-card)] md:p-6"
    >
      <h2 className="text-2xl font-extrabold text-foreground">Customer reviews</h2>

      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Summary */}
        <div className="md:col-span-4">
          <div className="flex items-center gap-2">
            <StarRow value={Math.round(baseRating)} size={5} />
            <span className="text-lg font-bold">{baseRating.toFixed(1)} out of 5</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {baseCount.toLocaleString()} global ratings
          </p>

          <div className="mt-4 space-y-1.5">
            {breakdown.map((b) => (
              <div key={b.star} className="flex items-center gap-2 text-xs">
                <span className="w-10 text-link">{b.star} star</span>
                <div className="h-3 flex-1 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full bg-rating"
                    style={{ width: `${(b.count / maxBd) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right text-muted-foreground">{b.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Review form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-md border border-border p-4 md:col-span-8"
          noValidate
        >
          <h3 className="text-base font-bold text-foreground">Write a review</h3>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold">Overall rating</label>
            <StarRow value={rating} size={6} onChange={setRating} />
            {errors.rating && <p className="mt-1 text-xs text-destructive">{errors.rating}</p>}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Your name</label>
              {user ? (
                <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                  Posting as {user.name}
                </p>
              ) : (
                <input
                  type="text"
                  value={author}
                  maxLength={60}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Rafiul I."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
                />
              )}
              {errors.author && <p className="mt-1 text-xs text-destructive">{errors.author}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Headline</label>
              <input
                type="text"
                value={title}
                maxLength={100}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What's most important to know?"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
              />
              {errors.title && <p className="mt-1 text-xs text-destructive">{errors.title}</p>}
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold">Your review</label>
            <textarea
              value={body}
              maxLength={1000}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="What did you like or dislike? Use it on a trip or specific occasion?"
              className="w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
            />
            <div className="mt-1 flex items-center justify-between">
              {errors.body ? (
                <p className="text-xs text-destructive">{errors.body}</p>
              ) : (
                <span className="text-xs text-muted-foreground">Min 10 characters</span>
              )}
              <span className="text-xs text-muted-foreground">{body.length}/1000</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={addReview.isPending}
            className="mt-3 rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground hover:brightness-95 disabled:opacity-60"
          >
            {addReview.isPending ? "Submitting..." : "Submit review"}
          </button>
        </form>
      </div>

      {/* Reviews list */}
      <div className="mt-6 border-t border-border pt-4">
        <h3 className="text-lg font-bold">
          {isLoading
            ? "Loading reviews..."
            : writtenCount === 0
              ? "No reviews yet — be the first!"
              : `${writtenCount} written review${writtenCount > 1 ? "s" : ""}`}
        </h3>

        <ul className="mt-4 space-y-5">
          {reviews.map((r) => (
            <li key={r.id} className="border-b border-border pb-4 last:border-b-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                      {r.author.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold">{r.author}</span>
                    {r.verifiedPurchase && (
                      <span className="text-xs font-semibold text-[oklch(0.55_0.18_145)]">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <StarRow value={r.rating} />
                    <span className="text-sm font-bold">{r.title}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Reviewed on{" "}
                    {new Date(r.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                {(isAdmin || r.isMine) && (
                  <button
                    onClick={() => deleteReview.mutate(r.id)}
                    disabled={deleteReview.isPending}
                    aria-label="Delete review"
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{r.body}</p>
            </li>
          ))}
        </ul>

        {lastPage > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3 text-sm">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-md border border-input px-3 py-1 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-muted-foreground">
              Page {page} of {lastPage}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              disabled={page === lastPage}
              className="rounded-md border border-input px-3 py-1 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
