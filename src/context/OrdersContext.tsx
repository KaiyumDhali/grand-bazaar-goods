import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type PlaceOrderPayload } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Order } from "@/lib/types";

export type { Order };

type OrdersContextValue = {
  orders: Order[];
  loading: boolean;
  /** Only signed-in customers can cancel from the storefront. */
  canCancel: boolean;
  placeOrder: (input: PlaceOrderPayload) => Promise<Order>;
  cancelOrder: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const OrdersContext = createContext<OrdersContextValue | null>(null);
const STORAGE_KEY = "shopio.orders.v2";

function readGuest(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuest(orders: Order[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // ignore
  }
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const { token, ready } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!token) {
      setOrders(readGuest());
      return;
    }
    setLoading(true);
    try {
      setOrders(await api.orders.list());
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!ready) return;
    refresh().catch(() => undefined);
  }, [ready, refresh]);

  const placeOrder: OrdersContextValue["placeOrder"] = async (input) => {
    const order = await api.orders.create(input);

    if (token) {
      setOrders((prev) => [order, ...prev]);
    } else {
      // Guests have no account to list orders from, so remember them in this browser.
      setOrders((prev) => {
        const next = [order, ...prev];
        writeGuest(next);
        return next;
      });
    }
    return order;
  };

  const cancelOrder: OrdersContextValue["cancelOrder"] = async (id) => {
    const updated = await api.orders.cancel(id);
    setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
  };

  return (
    <OrdersContext.Provider
      value={{ orders, loading, canCancel: Boolean(token), placeOrder, cancelOrder, refresh }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error("useOrders must be used within OrdersProvider");
  return ctx;
}
