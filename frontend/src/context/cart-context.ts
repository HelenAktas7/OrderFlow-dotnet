import { createContext, useContext } from "react";
import type { CartItem } from "../types/order";
import type { Product } from "../types/product";

export type CartContextValue = {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  addToCart: (product: Product) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
};

export const CartContext = createContext<CartContextValue | undefined>(
  undefined,
);

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart sadece CartProvider içinde kullanılabilir.");
  }

  return context;
}