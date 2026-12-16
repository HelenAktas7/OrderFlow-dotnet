import { apiRequest } from "./client";
import type { PagedResult } from "../types/common";
import type {
  CreateOrderRequest,
  OrderDetail,
  OrderSummary,
} from "../types/order";

export function createOrder(params: {
  token: string;
  idempotencyKey: string;
  payload: CreateOrderRequest;
}) {
  return apiRequest<OrderDetail>("/api/orders", {
    method: "POST",
    token: params.token,
    headers: {
      "Idempotency-Key": params.idempotencyKey,
    },
    body: params.payload,
  });
}

export function getOrders(params: {
  token: string;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
}) {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    pageSize: String(params.pageSize ?? 20),
  });

  return apiRequest<PagedResult<OrderSummary>>(
    `/api/orders?${query.toString()}`,
    {
      token: params.token,
      signal: params.signal,
    },
  );
}

export function getOrderById(
  orderId: string,
  token: string,
  signal?: AbortSignal,
) {
  return apiRequest<OrderDetail>(`/api/orders/${orderId}`, {
    token,
    signal,
  });
}

export type OrderFulfillmentStatus =
  | "Preparing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export function updateOrderStatus(
  orderId: string,
  status: OrderFulfillmentStatus,
  token: string,
) {
  return apiRequest<OrderDetail>(`/api/orders/${orderId}/status`, {
    method: "PUT",
    token,
    body: { status },
  });
}