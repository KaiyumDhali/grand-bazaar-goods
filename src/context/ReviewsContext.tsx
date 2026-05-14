import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Review = {
  id: string;
  productId: string;
  author: string;
  rating: number; // 1-5
  title: string;
  body: string;
  createdAt: number;
};

type ReviewsContextValue = {
  reviews: Review[];
  forProduct: (productId: string) => Review[];
  add: (input: Omit<Review, "id" | "createdAt">) => void;
  remove: (id: string) => void;
};

const ReviewsContext = createContext<ReviewsContextValue | null>(null);
const STORAGE_KEY = "shopio.reviews.v1";

export function ReviewsProvider({ children }: { children: ReactNode }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) setReviews(JSON.parse(raw));
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // ignore
    }
  }, [reviews, hydrated]);

  const forProduct = (productId: string) =>
    reviews
      .filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt - a.createdAt);

  const add: ReviewsContextValue["add"] = (input) => {
    setReviews((prev) => [
      ...prev,
      {
        ...input,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
      },
    ]);
  };

  const remove = (id: string) =>
    setReviews((prev) => prev.filter((r) => r.id !== id));

  return (
    <ReviewsContext.Provider value={{ reviews, forProduct, add, remove }}>
      {children}
    </ReviewsContext.Provider>
  );
}

export function useReviews() {
  const ctx = useContext(ReviewsContext);
  if (!ctx) throw new Error("useReviews must be used within ReviewsProvider");
  return ctx;
}
