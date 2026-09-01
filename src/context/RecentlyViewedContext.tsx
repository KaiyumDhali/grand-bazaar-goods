import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type RecentContextValue = {
  ids: string[];
  push: (id: string) => void;
  clear: () => void;
};

const RecentContext = createContext<RecentContextValue | null>(null);
const STORAGE_KEY = "shopio.recent.v1";
const MAX = 8;

export function RecentlyViewedProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) setIds(JSON.parse(raw));
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  }, [ids, hydrated]);

  const push = (id: string) =>
    setIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, MAX));

  const clear = () => setIds([]);

  return (
    <RecentContext.Provider value={{ ids, push, clear }}>{children}</RecentContext.Provider>
  );
}

export function useRecentlyViewed() {
  const ctx = useContext(RecentContext);
  if (!ctx) throw new Error("useRecentlyViewed must be used within RecentlyViewedProvider");
  return ctx;
}
