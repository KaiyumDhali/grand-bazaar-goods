import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api, errorMessage, type CartResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Product } from "@/lib/types";

export type CartItem = {
  id: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
};

type Addable = Pick<Product, "id" | "title" | "price" | "image">;

type CartContextValue = {
  items: CartItem[];
  totalCount: number;
  totalPrice: number;
  /** Resolves to false (after showing an error toast) when the server refuses, e.g. out of stock. */
  addItem: (product: Addable, quantity?: number) => Promise<boolean>;
  removeItem: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  /** Empty the cart everywhere (local and, when signed in, on the server). */
  clearCart: () => Promise<void>;
  /** Reset local state only (use after an order, which already emptied the server cart). */
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "shopio.cart.v1";

function readGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    if (items.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function fromServer(res: CartResponse): CartItem[] {
  return res.items.map((i) => ({
    id: i.id,
    title: i.title,
    price: i.price,
    image: i.image ?? "",
    quantity: i.quantity,
  }));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { token, ready } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  // Load the right cart whenever the signed-in state changes.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    if (!token) {
      setItems(readGuestCart());
      return;
    }

    (async () => {
      try {
        const guest = readGuestCart();
        // Fold the browser cart into the account cart once, right after signing in.
        const res = guest.length
          ? await api.cart.merge(guest.map((g) => ({ id: g.id, quantity: g.quantity })))
          : await api.cart.get();
        if (guest.length) writeGuestCart([]);
        if (!cancelled) setItems(fromServer(res));
      } catch {
        // Leave the current items in place; the next action will surface any real error.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  const guestUpdate = (fn: (prev: CartItem[]) => CartItem[]) => {
    setItems((prev) => {
      const next = fn(prev);
      writeGuestCart(next);
      return next;
    });
  };

  const addItem: CartContextValue["addItem"] = useCallback(
    async (product, quantity = 1) => {
      if (token) {
        try {
          setItems(fromServer(await api.cart.add(product.id, quantity)));
          return true;
        } catch (e) {
          toast.error(errorMessage(e));
          return false;
        }
      }
      guestUpdate((prev) => {
        const existing = prev.find((i) => i.id === product.id);
        if (existing) {
          return prev.map((i) =>
            i.id === product.id ? { ...i, quantity: i.quantity + quantity } : i,
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            title: product.title,
            price: product.price,
            image: product.image,
            quantity,
          },
        ];
      });
      return true;
    },
    [token],
  );

  const removeItem = useCallback(
    async (id: string) => {
      if (token) {
        try {
          setItems(fromServer(await api.cart.remove(id)));
        } catch (e) {
          toast.error(errorMessage(e));
        }
        return;
      }
      guestUpdate((prev) => prev.filter((i) => i.id !== id));
    },
    [token],
  );

  const updateQuantity = useCallback(
    async (id: string, quantity: number) => {
      if (token) {
        try {
          const res =
            quantity <= 0 ? await api.cart.remove(id) : await api.cart.update(id, quantity);
          setItems(fromServer(res));
        } catch (e) {
          toast.error(errorMessage(e));
        }
        return;
      }
      guestUpdate((prev) =>
        quantity <= 0
          ? prev.filter((i) => i.id !== id)
          : prev.map((i) => (i.id === id ? { ...i, quantity } : i)),
      );
    },
    [token],
  );

  const clearCart = useCallback(async () => {
    if (token) {
      try {
        setItems(fromServer(await api.cart.clear()));
      } catch (e) {
        toast.error(errorMessage(e));
      }
      return;
    }
    guestUpdate(() => []);
  }, [token]);

  const clear = useCallback(() => {
    setItems([]);
    writeGuestCart([]);
  }, []);

  const totalCount = items.reduce((s, i) => s + i.quantity, 0);
  const totalPrice = items.reduce((s, i) => s + i.quantity * i.price, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        totalPrice,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        clear,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
