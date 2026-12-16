import { apiRequest } from "./client";
import type { SalesSummary } from "../types/order";

export function getSalesSummary(token: string, signal?: AbortSignal) {
  return apiRequest<SalesSummary>("/api/admin/reports/sales-summary", {
    token,
    signal,
  });
}
