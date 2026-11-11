import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Product } from "@/lib/types";

export type WishlistItem = {
  id: string;
  title: string;
  price: number;
  image: string;
};

type WishlistContextValue = {
  items: WishlistItem[];
  count: number;
  has: (id: string) => boolean;
  toggle: (product: Pick<Product, "id" | "title" | "price" | "image">) => boolean; // returns new state (true = added)
  remove: (id: string) => void;
  clear: () => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);
const STORAGE_KEY = "shopio.wishlist.v1";

function readGuest(): WishlistItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuest(items: WishlistItem[]) {
  try {
    if (items.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

const snapshot = (p: Pick<Product, "id" | "title" | "price" | "image">): WishlistItem => ({
  id: p.id,
  title: p.title,
  price: p.price,
  image: p.image,
});

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { token, ready } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    if (!token) {
      setItems(readGuest());
      return;
    }

    (async () => {
      try {
        let server = await api.wishlist.list();
        const guest = readGuest();
        const missing = guest.filter((g) => !server.some((s) => s.id === g.id));

        if (missing.length) {
          // Save the browser wishlist to the account, ignoring products that no longer exist.
          for (const g of missing) {
            try {
              await api.wishlist.toggle(g.id);
            } catch {
              // skip
            }
          }
          server = await api.wishlist.list();
        }
        if (guest.length) writeGuest([]);
        if (!cancelled) setItems(server.map(snapshot));
      } catch {
        // keep whatever is on screen
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  const refetch = useCallback(async () => {
    try {
      setItems((await api.wishlist.list()).map(snapshot));
    } catch {
      // ignore
    }
  }, []);

  const has = (id: string) => items.some((i) => i.id === id);

  const toggle: WishlistContextValue["toggle"] = (product) => {
    const exists = items.some((i) => i.id === product.id);
    const next = exists ? items.filter((i) => i.id !== product.id) : [...items, snapshot(product)];

    setItems(next);
    if (token) {
      api.wishlist.toggle(product.id).catch((e) => {
        toast.error(errorMessage(e));
        void refetch();
      });
    } else {
      writeGuest(next);
    }
    return !exists;
  };

  const remove = (id: string) => {
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    if (token) {
      api.wishlist.remove(id).catch((e) => {
        toast.error(errorMessage(e));
        void refetch();
      });
    } else {
      writeGuest(next);
    }
  };

  const clear = () => {
    setItems([]);
    if (token) {
      api.wishlist.clear().catch((e) => {
        toast.error(errorMessage(e));
        void refetch();
      });
    } else {
      writeGuest([]);
    }
  };

  return (
    <WishlistContext.Provider value={{ items, count: items.length, has, toggle, remove, clear }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
