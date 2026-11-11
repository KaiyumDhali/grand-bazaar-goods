import type {
  Category,
  ContactMessage,
  Coupon,
  DashboardData,
  Order,
  Paginated,
  PaymentMethod,
  Product,
  Review,
  ReviewSummary,
  SavedAddress,
  ShippingAddress,
  User,
} from "@/lib/types";

/**
 * Base URL of the Laravel API. Set VITE_API_URL in `.env` (see `.env.example`), e.g.
 * https://api.example.com/api/v1
 */
export const API_URL: string = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

const TOKEN_KEY = "shopio.token.v1";
const listeners = new Set<() => void>();

export function getToken(): string | null {
  try {
    return typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage unavailable: the session just won't persist
  }
  listeners.forEach((l) => l());
}

export function onTokenChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }

  /** First validation message for a field, if any. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

export function errorMessage(
  e: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (e instanceof ApiError) {
    const first = Object.values(e.errors)[0]?.[0];
    return first ?? e.message ?? fallback;
  }
  return e instanceof Error && e.message ? e.message : fallback;
}

type Query = Record<string, string | number | boolean | null | undefined>;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Send the bearer token when one exists (default true). */
  auth?: boolean;
};

function buildUrl(path: string, query?: Query) {
  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `${url}?${s}` : url;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = true } = opts;
  const token = auth ? getToken() : null;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please check your connection and try again.");
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON body
  }

  if (!res.ok) {
    const d = (data ?? {}) as { message?: string; errors?: Record<string, string[]> };
    // An expired or revoked token: forget it so the UI falls back to guest mode.
    if (res.status === 401 && token) setToken(null);
    throw new ApiError(res.status, d.message ?? `Request failed (${res.status})`, d.errors ?? {});
  }

  return data as T;
}

type Data<T> = { data: T };

export type ProductParams = {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  prime?: boolean;
  inStock?: boolean;
  sort?: string;
  perPage?: number;
  page?: number;
};

export type CartResponse = {
  items: {
    id: string;
    title: string;
    price: number;
    image: string | null;
    quantity: number;
    inStock: boolean;
  }[];
  totalCount: number;
  totalPrice: number;
  totals: { subtotal: number; discount: number; shipping: number; tax: number; total: number };
};

export type PlaceOrderPayload = {
  items: { productId: number; quantity: number }[];
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
  shippingAddress: ShippingAddress;
};

export type ProductInput = {
  categoryId: number;
  sku?: string | null;
  title: string;
  brand?: string | null;
  description?: string | null;
  features?: string[];
  price: number;
  oldPrice?: number | null;
  stock: number;
  prime?: boolean;
  badge?: string | null;
  isActive?: boolean;
  images?: string[];
};

export type CouponInput = {
  code: string;
  label: string;
  type: Coupon["type"];
  value: number;
  minSubtotal?: number;
  maxUses?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
  isPublic?: boolean;
};

export type CategoryInput = {
  name: string;
  slug?: string | null;
  image?: string | null;
  sortOrder?: number;
  isActive?: boolean;
};

export const api = {
  auth: {
    register: (b: { name: string; email: string; password: string; phone?: string }) =>
      request<{ user: User; token: string }>("/auth/register", {
        method: "POST",
        body: b,
        auth: false,
      }),
    login: (b: { email: string; password: string }) =>
      request<{ user: User; token: string }>("/auth/login", {
        method: "POST",
        body: b,
        auth: false,
      }),
    logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
    me: () => request<Data<User>>("/auth/me").then((r) => r.data),
    updateProfile: (b: { name?: string; email?: string; phone?: string | null }) =>
      request<Data<User>>("/auth/profile", { method: "PUT", body: b }).then((r) => r.data),
    changePassword: (b: { currentPassword: string; password: string }) =>
      request<{ message: string }>("/auth/password", { method: "PUT", body: b }),
    forgotPassword: (email: string) =>
      request<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: { email },
        auth: false,
      }),
    resetPassword: (b: { token: string; email: string; password: string }) =>
      request<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: b,
        auth: false,
      }),
  },

  categories: () => request<Data<Category[]>>("/categories", { auth: false }).then((r) => r.data),
  category: (slug: string) =>
    request<Data<Category>>(`/categories/${encodeURIComponent(slug)}`, { auth: false }).then(
      (r) => r.data,
    ),

  products: (params: ProductParams = {}) =>
    request<Paginated<Product>>("/products", { query: params, auth: false }),
  product: (id: string) =>
    request<Data<Product>>(`/products/${encodeURIComponent(id)}`, { auth: false }).then(
      (r) => r.data,
    ),
  related: (id: string) =>
    request<Data<Product[]>>(`/products/${encodeURIComponent(id)}/related`, { auth: false }).then(
      (r) => r.data,
    ),
  deals: () =>
    request<{ deals: Product[]; others: Product[]; endsAt: string }>("/deals", { auth: false }),

  reviews: (productId: string, page = 1) =>
    request<Paginated<Review> & { summary: ReviewSummary }>(
      `/products/${encodeURIComponent(productId)}/reviews`,
      {
        query: { page },
        auth: false,
      },
    ),
  addReview: (
    productId: string,
    b: { author?: string; rating: number; title: string; body: string },
  ) =>
    request<Data<Review>>(`/products/${encodeURIComponent(productId)}/reviews`, {
      method: "POST",
      body: b,
    }).then((r) => r.data),
  deleteReview: (id: string) =>
    request<{ message: string }>(`/reviews/${encodeURIComponent(id)}`, { method: "DELETE" }),

  coupons: () => request<Data<Coupon[]>>("/coupons", { auth: false }).then((r) => r.data),
  validateCoupon: (code: string, subtotal: number) =>
    request<{
      valid: boolean;
      message: string;
      coupon: Coupon;
      discount: number;
      freeShipping: boolean;
    }>("/coupons/validate", { method: "POST", body: { code, subtotal }, auth: false }),

  contact: (b: { name: string; email: string; message: string }) =>
    request<{ message: string }>("/contact", { method: "POST", body: b, auth: false }),

  orders: {
    list: () => request<Paginated<Order>>("/orders").then((r) => r.data),
    create: (b: PlaceOrderPayload) =>
      request<Data<Order>>("/orders", { method: "POST", body: b }).then((r) => r.data),
    cancel: (id: string) =>
      request<Data<Order>>(`/orders/${encodeURIComponent(id)}/cancel`, { method: "POST" }).then(
        (r) => r.data,
      ),
    track: (orderNumber: string, email: string) =>
      request<Data<Order>>("/orders/track", { query: { orderNumber, email }, auth: false }).then(
        (r) => r.data,
      ),
  },

  cart: {
    get: () => request<CartResponse>("/cart"),
    add: (productId: string, quantity = 1) =>
      request<CartResponse>("/cart/items", {
        method: "POST",
        body: { productId: Number(productId), quantity },
      }),
    update: (productId: string, quantity: number) =>
      request<CartResponse>(`/cart/items/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        body: { quantity },
      }),
    remove: (productId: string) =>
      request<CartResponse>(`/cart/items/${encodeURIComponent(productId)}`, { method: "DELETE" }),
    clear: () => request<CartResponse>("/cart", { method: "DELETE" }),
    merge: (items: { id: string; quantity: number }[]) =>
      request<CartResponse>("/cart/merge", { method: "POST", body: { items } }),
  },

  wishlist: {
    list: () => request<Data<Product[]>>("/wishlist").then((r) => r.data),
    toggle: (productId: string) =>
      request<{ added: boolean; count: number }>(`/wishlist/${encodeURIComponent(productId)}`, {
        method: "POST",
      }),
    remove: (productId: string) =>
      request<{ count: number }>(`/wishlist/${encodeURIComponent(productId)}`, {
        method: "DELETE",
      }),
    clear: () => request<{ count: number }>("/wishlist", { method: "DELETE" }),
  },

  recentlyViewed: {
    list: () => request<Data<Product[]>>("/recently-viewed").then((r) => r.data),
    push: (productId: string) =>
      request<{ message: string }>("/recently-viewed", {
        method: "POST",
        body: { productId: Number(productId) },
      }),
    clear: () => request<{ message: string }>("/recently-viewed", { method: "DELETE" }),
  },

  addresses: {
    list: () => request<Data<SavedAddress[]>>("/addresses").then((r) => r.data),
    create: (b: Omit<SavedAddress, "id">) =>
      request<Data<SavedAddress>>("/addresses", { method: "POST", body: b }).then((r) => r.data),
    update: (id: number, b: Partial<Omit<SavedAddress, "id">>) =>
      request<Data<SavedAddress>>(`/addresses/${id}`, { method: "PUT", body: b }).then(
        (r) => r.data,
      ),
    remove: (id: number) => request<{ message: string }>(`/addresses/${id}`, { method: "DELETE" }),
  },

  admin: {
    dashboard: () => request<DashboardData>("/admin/dashboard"),

    products: (
      q: { q?: string; status?: string; lowStock?: boolean; page?: number; perPage?: number } = {},
    ) => request<Paginated<Product>>("/admin/products", { query: q }),
    createProduct: (b: ProductInput) =>
      request<Data<Product>>("/admin/products", { method: "POST", body: b }).then((r) => r.data),
    updateProduct: (id: string, b: Partial<ProductInput>) =>
      request<Data<Product>>(`/admin/products/${id}`, { method: "PUT", body: b }).then(
        (r) => r.data,
      ),
    deleteProduct: (id: string) =>
      request<{ message: string }>(`/admin/products/${id}`, { method: "DELETE" }),

    categories: () => request<Data<Category[]>>("/admin/categories").then((r) => r.data),
    createCategory: (b: CategoryInput) =>
      request<Data<Category>>("/admin/categories", { method: "POST", body: b }).then((r) => r.data),
    updateCategory: (id: number, b: Partial<CategoryInput>) =>
      request<Data<Category>>(`/admin/categories/${id}`, { method: "PUT", body: b }).then(
        (r) => r.data,
      ),
    deleteCategory: (id: number) =>
      request<{ message: string }>(`/admin/categories/${id}`, { method: "DELETE" }),

    coupons: () => request<Data<Coupon[]>>("/admin/coupons").then((r) => r.data),
    createCoupon: (b: CouponInput) =>
      request<Data<Coupon>>("/admin/coupons", { method: "POST", body: b }).then((r) => r.data),
    updateCoupon: (id: number, b: Partial<CouponInput>) =>
      request<Data<Coupon>>(`/admin/coupons/${id}`, { method: "PUT", body: b }).then((r) => r.data),
    deleteCoupon: (id: number) =>
      request<{ message: string }>(`/admin/coupons/${id}`, { method: "DELETE" }),

    orders: (q: { status?: string; paymentStatus?: string; q?: string; page?: number } = {}) =>
      request<Paginated<Order>>("/admin/orders", { query: q }),
    updateOrder: (dbId: number, b: { status?: string; paymentStatus?: string }) =>
      request<Data<Order>>(`/admin/orders/${dbId}`, { method: "PUT", body: b }).then((r) => r.data),

    reviews: (q: { page?: number } = {}) =>
      request<Paginated<Review>>("/admin/reviews", { query: q }),
    users: (q: { q?: string; page?: number } = {}) =>
      request<Paginated<User>>("/admin/users", { query: q }),

    messages: (q: { status?: string; page?: number } = {}) =>
      request<{ data: ContactMessage[]; current_page: number; last_page: number; total: number }>(
        "/admin/messages",
        {
          query: q,
        },
      ),
    updateMessage: (id: number, status: ContactMessage["status"]) =>
      request<ContactMessage>(`/admin/messages/${id}`, { method: "PATCH", body: { status } }),
    deleteMessage: (id: number) =>
      request<{ message: string }>(`/admin/messages/${id}`, { method: "DELETE" }),

    upload: async (file: File): Promise<{ path: string; url: string }> => {
      const token = getToken();
      const form = new FormData();
      form.append("image", file);
      let res: Response;
      try {
        res = await fetch(buildUrl("/admin/uploads"), {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: form,
        });
      } catch {
        throw new ApiError(0, "Cannot reach the server.");
      }
      const data = (await res.json().catch(() => ({}))) as {
        path?: string;
        url?: string;
        message?: string;
        errors?: Record<string, string[]>;
      };
      if (!res.ok || !data.path || !data.url) {
        throw new ApiError(res.status, data.message ?? "Upload failed", data.errors ?? {});
      }
      return { path: data.path, url: data.url };
    },
  },
};
