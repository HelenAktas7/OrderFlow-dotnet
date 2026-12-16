export type Product = {
  id: string;
  sku: string;
  name: string;
  price: number;
  stockQuantity: number;
  createdAtUtc: string;
};

export type CreateProductRequest = {
  sku: string;
  name: string;
  price: number;
  stockQuantity: number;
};

export type UpdateProductRequest = {
  price: number;
  stockQuantity: number;
};
