import { createContext, useContext } from "react";

export type FavoritesContextValue = {
  favoriteIds: string[];
  favoriteCount: number;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string) => void;
};

export const FavoritesContext = createContext<FavoritesContextValue | undefined>(
  undefined,
);

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error("useFavorites sadece FavoritesProvider içinde kullanılabilir.");
  }

  return context;
}
