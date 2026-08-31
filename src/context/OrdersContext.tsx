import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartItem } from "@/context/CartContext";

export type Order = {
  id: string;
  createdAt: number;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentMethod: string;
  status: "Processing" | "Shipped" | "Delivered";
  shippingAddress: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
  };
};

type OrdersContextValue = {
  orders: Order[];
  addOrder: (input: Omit<Order, "id" | "createdAt" | "status">) => Order;
  cancelOrder: (id: string) => void;
};

const OrdersContext = createContext<OrdersContextValue | null>(null);
const STORAGE_KEY = "shopio.orders.v1";

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) setOrders(JSON.parse(raw));
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders, hydrated]);

  const addOrder: OrdersContextValue["addOrder"] = (input) => {
    const order: Order = {
      ...input,
      id: `SHP-${Date.now().toString().slice(-8)}`,
      createdAt: Date.now(),
      status: "Processing",
    };
    setOrders((prev) => [order, ...prev]);
    return order;
  };

  const cancelOrder = (id: string) =>
    setOrders((prev) => prev.filter((o) => o.id !== id));

  return (
    <OrdersContext.Provider value={{ orders, addOrder, cancelOrder }}>
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error("useOrders must be used within OrdersProvider");
  return ctx;
}
