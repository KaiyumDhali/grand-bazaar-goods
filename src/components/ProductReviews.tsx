import { useMemo, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useReviews } from "@/context/ReviewsContext";

const reviewSchema = z.object({
  author: z
    .string()
    .trim()
    .min(1, { message: "Please enter your name" })
    .max(60, { message: "Name must be under 60 characters" }),
  rating: z
    .number()
    .int()
    .min(1, { message: "Please pick a star rating" })
    .max(5),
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
  const sizeCls =
    size >= 6 ? "h-6 w-6" : size === 5 ? "h-5 w-5" : "h-4 w-4";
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
  baseRating: number;
  baseCount: number;
}) {
  const { forProduct, add, remove } = useReviews();
  const userReviews = forProduct(productId);

  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Combined avg: blend mock baseline with user reviews
  const { combinedAvg, totalCount, breakdown } = useMemo(() => {
    const sumUser = userReviews.reduce((s, r) => s + r.rating, 0);
    const total = baseCount + userReviews.length;
    const avg =
      total === 0
        ? 0
        : (baseRating * baseCount + sumUser) / total;
    const bd = [5, 4, 3, 2, 1].map((star) => {
      const c = userReviews.filter((r) => r.rating === star).length;
      return { star, count: c };
    });
    return { combinedAvg: avg, totalCount: total, breakdown: bd };
  }, [userReviews, baseRating, baseCount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = reviewSchema.safeParse({ author, rating, title, body });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    add({ productId, ...result.data });
    setAuthor("");
    setRating(0);
    setTitle("");
    setBody("");
    toast.success("Thanks for your review!");
  };

  const maxBd = Math.max(1, ...breakdown.map((b) => b.count));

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
            <StarRow value={Math.round(combinedAvg)} size={5} />
            <span className="text-lg font-bold">{combinedAvg.toFixed(1)} out of 5</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {totalCount.toLocaleString()} global ratings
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
            {errors.rating && (
              <p className="mt-1 text-xs text-destructive">{errors.rating}</p>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Your name</label>
              <input
                type="text"
                value={author}
                maxLength={60}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Rafiul I."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
              />
              {errors.author && (
                <p className="mt-1 text-xs text-destructive">{errors.author}</p>
              )}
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
              {errors.title && (
                <p className="mt-1 text-xs text-destructive">{errors.title}</p>
              )}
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
            className="mt-3 rounded-full bg-[image:var(--gradient-cta)] px-6 py-2 text-sm font-bold text-accent-foreground hover:brightness-95"
          >
            Submit review
          </button>
        </form>
      </div>

      {/* Reviews list */}
      <div className="mt-6 border-t border-border pt-4">
        <h3 className="text-lg font-bold">
          {userReviews.length === 0
            ? "No reviews yet — be the first!"
            : `${userReviews.length} review${userReviews.length > 1 ? "s" : ""}`}
        </h3>

        <ul className="mt-4 space-y-5">
          {userReviews.map((r) => (
            <li key={r.id} className="border-b border-border pb-4 last:border-b-0">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                      {r.author.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold">{r.author}</span>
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
                <button
                  onClick={() => {
                    remove(r.id);
                    toast.success("Review removed");
                  }}
                  aria-label="Delete review"
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{r.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
