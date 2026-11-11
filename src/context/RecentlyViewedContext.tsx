import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Product } from "@/lib/types";

export type RecentItem = { id: string; title: string; price: number; image: string };

type RecentContextValue = {
  items: RecentItem[];
  push: (product: Pick<Product, "id" | "title" | "price" | "image">) => void;
  clear: () => void;
};

const RecentContext = createContext<RecentContextValue | null>(null);
const STORAGE_KEY = "shopio.recent.v2";
const MAX = 8;

function readGuest(): RecentItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuest(items: RecentItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function RecentlyViewedProvider({ children }: { children: ReactNode }) {
  const { token, ready } = useAuth();
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    if (!token) {
      setItems(readGuest());
      return;
    }

    api.recentlyViewed
      .list()
      .then((list) => {
        if (!cancelled) {
          setItems(list.map((p) => ({ id: p.id, title: p.title, price: p.price, image: p.image })));
        }
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });

    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  const push: RecentContextValue["push"] = (product) => {
    const entry: RecentItem = {
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
    };

    setItems((prev) => {
      const next = [entry, ...prev.filter((x) => x.id !== entry.id)].slice(0, MAX);
      if (!token) writeGuest(next);
      return next;
    });

    if (token) api.recentlyViewed.push(product.id).catch(() => undefined);
  };

  const clear = () => {
    setItems([]);
    if (token) api.recentlyViewed.clear().catch(() => undefined);
    else writeGuest([]);
  };

  return <RecentContext.Provider value={{ items, push, clear }}>{children}</RecentContext.Provider>;
}

export function useRecentlyViewed() {
  const ctx = useContext(RecentContext);
  if (!ctx) throw new Error("useRecentlyViewed must be used within RecentlyViewedProvider");
  return ctx;
}
