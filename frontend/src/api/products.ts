import { apiRequest } from "./client";
import type { PagedResult } from "../types/common";
import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from "../types/product";

export function getProducts(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  signal?: AbortSignal;
}) {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    pageSize: String(params.pageSize ?? 20),
  });

  if (params.search) {
    query.set("search", params.search);
  }

  return apiRequest<PagedResult<Product>>(`/api/products?${query.toString()}`, {
    signal: params.signal,
  });
}

export function getProductById(productId: string, signal?: AbortSignal) {
  return apiRequest<Product>(`/api/products/${productId}`, {
    signal,
  });
}

export function createProduct(payload: CreateProductRequest, token: string) {
  return apiRequest<Product>("/api/products", {
    method: "POST",
    token,
    body: payload,
  });
}

export function updateProduct(
  productId: string,
  payload: UpdateProductRequest,
  token: string,
) {
  return apiRequest<Product>(`/api/products/${productId}`, {
    method: "PUT",
    token,
    body: payload,
  });
}
