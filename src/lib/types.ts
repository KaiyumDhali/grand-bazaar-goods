// Shapes returned by the Laravel API (see backend/app/Http/Resources).

export type Product = {
  id: string;
  title: string;
  image: string;
  images?: string[];
  price: number;
  oldPrice?: number | null;
  rating: number;
  reviews: number;
  prime?: boolean;
  badge?: string | null;
  brand?: string | null;
  description?: string | null;
  features?: string[];
  inStock?: boolean;
  /** Category slug. */
  category: string;
  categoryName?: string;
  // Only present for administrators:
  sku?: string | null;
  stock?: number;
  isActive?: boolean;
  categoryId?: number;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  href: string;
  productsCount?: number;
  sortOrder?: number;
  isActive?: boolean;
};

export type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
  createdAt?: string;
};

export type Coupon = {
  code: string;
  label: string;
  type: "percent" | "fixed" | "freeship";
  value: number;
  minSubtotal: number;
  // Admin only:
  id?: number;
  maxUses?: number | null;
  usedCount?: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
  isPublic?: boolean;
};

export type ShippingAddress = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
};

export type OrderStatus = "Processing" | "Shipped" | "Delivered" | "Cancelled";

export type OrderItem = {
  id: string;
  title: string;
  price: number;
  image: string | null;
  quantity: number;
};

export type Order = {
  id: string;
  createdAt: number;
  createdAtIso: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode: string | null;
  paymentMethod: string;
  paymentMethodCode: "card" | "cod" | "wallet";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  status: OrderStatus;
  shippingAddress: ShippingAddress;
  // Only present for administrators:
  dbId?: number;
  userId?: number | null;
};

export type Review = {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  /** True when the signed-in customer wrote this review. */
  isMine?: boolean;
  createdAt: number;
};

export type ReviewSummary = {
  average: number;
  count: number;
  distribution: Record<string, number>;
};

export type SavedAddress = {
  id: number;
  label: string | null;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export type PageMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type Paginated<T> = { data: T[]; meta: PageMeta };

export type PaymentMethod = "card" | "cod" | "wallet";

export type ContactMessage = {
  id: number;
  name: string;
  email: string;
  message: string;
  status: "new" | "read" | "resolved";
  created_at: string;
};

export type DashboardData = {
  totals: {
    orders: number;
    revenue: number;
    customers: number;
    products: number;
    unreadMessages: number;
  };
  ordersByStatus: Record<OrderStatus, number>;
  salesLast30Days: { day: string; orders: number; revenue: number }[];
  lowStock: { id: string; title: string; stock: number }[];
  recentOrders: Order[];
};
