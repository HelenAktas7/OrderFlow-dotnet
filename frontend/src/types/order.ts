import type { Product } from "./product";

export type PaymentSimulationToken = "sim-approved" | "sim-declined";

export type CartItem = {
  product: Product;
  quantity: number;
};

export type CreateOrderItemRequest = {
  productId: string;
  quantity: number;
};

export type CreateOrderRequest = {
  simulationToken: PaymentSimulationToken;
  items: CreateOrderItemRequest[];
};

export type OrderItem = {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type OrderDetail = {
  id: string;
  userId: string;
  status: string;
  paymentStatus: string;
  paymentReference: string | null;
  totalAmount: number;
  createdAtUtc: string;
  items: OrderItem[];
};

export type OrderSummary = {
  id: string;
  status: string;
  totalAmount: number;
  createdAtUtc: string;
};

export type SalesSummary = {
  totalOrders: number;
  confirmedOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
};