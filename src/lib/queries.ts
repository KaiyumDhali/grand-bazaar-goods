import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type ProductParams } from "@/lib/api";

export const qk = {
  categories: ["categories"] as const,
  products: (p: ProductParams) => ["products", p] as const,
  product: (id: string) => ["product", id] as const,
  related: (id: string) => ["related", id] as const,
  deals: ["deals"] as const,
  coupons: ["coupons"] as const,
  reviews: (id: string, page: number) => ["reviews", id, page] as const,
};

export function useCategories() {
  return useQuery({ queryKey: qk.categories, queryFn: api.categories, staleTime: 5 * 60_000 });
}

export function useProducts(params: ProductParams, enabled = true) {
  return useQuery({
    queryKey: qk.products(params),
    queryFn: () => api.products(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useDeals() {
  return useQuery({ queryKey: qk.deals, queryFn: api.deals });
}

export function useRelated(id: string) {
  return useQuery({ queryKey: qk.related(id), queryFn: () => api.related(id) });
}

export function usePublicCoupons() {
  return useQuery({ queryKey: qk.coupons, queryFn: api.coupons, staleTime: 5 * 60_000 });
}

export function useProductReviews(productId: string, page = 1) {
  return useQuery({
    queryKey: qk.reviews(productId, page),
    queryFn: () => api.reviews(productId, page),
    placeholderData: keepPreviousData,
  });
}
