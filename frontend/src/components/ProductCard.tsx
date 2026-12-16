import { useCart } from "../context/cart-context";
import { useFavorites } from "../context/favorites-context";
import type { Product } from "../types/product";
import { formatPrice } from "../utils/formatters";
import { getOriginalPrice, getProductVisual } from "../utils/productVisuals";

type ProductCardProps = {
  product: Product;
  onSelectDetails: (productId: string) => void;
};

export function ProductCard({ product, onSelectDetails }: ProductCardProps) {
  const { items, addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  const isInStock = product.stockQuantity > 0;
  const cartItem = items.find((item) => item.product.id === product.id);
  const reachedStockLimit =
    cartItem !== undefined && cartItem.quantity >= product.stockQuantity;
  const visual = getProductVisual(product);
  const favorited = isFavorite(product.id);
  const originalPrice = getOriginalPrice(product.price, visual.discountPercent);

  return (
    <article className="product-card">
      <div
        className="product-visual clickable-visual"
        onClick={() => onSelectDetails(product.id)}
      >
        {visual.image ? (
          <img
            src={visual.image}
            alt={product.name}
            className="product-image"
            loading="lazy"
          />
        ) : (
          <span className="product-visual-fallback" aria-hidden="true">
            OF
          </span>
        )}

        <div className="card-badges">
          {visual.discountPercent > 0 && (
            <span className="badge-discount">%{visual.discountPercent}</span>
          )}
          {visual.isBestSeller && (
            <span className="badge-bestseller">Çok Satan</span>
          )}
        </div>

        <button
          type="button"
          className={
            favorited ? "favorite-icon-btn active" : "favorite-icon-btn"
          }
          aria-label={favorited ? "Favorilerden çıkar" : "Favorilere ekle"}
          onClick={(event) => {
            event.stopPropagation();
            toggleFavorite(product.id);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20.4 4.8 13.5a4.8 4.8 0 0 1 6.8-6.8L12 7.2l.4-.5a4.8 4.8 0 0 1 6.8 6.8L12 20.4Z" />
          </svg>
        </button>
      </div>

      <div className="product-info">
        <div className="product-meta-row">
          <span className="product-brand">{visual.brand}</span>
          <span className="product-rating">
            ★ {visual.rating.toFixed(1)} ({visual.reviewCount})
          </span>
        </div>

        <button
          type="button"
          className="product-title-button"
          onClick={() => onSelectDetails(product.id)}
        >
          <h3>{product.name}</h3>
        </button>

        <div className="product-bottom">
          <div className="price-stack">
            {visual.discountPercent > 0 && (
              <span className="original-price">
                {formatPrice(originalPrice)}
              </span>
            )}
            <strong className="product-price">
              {formatPrice(product.price)}
            </strong>
          </div>

          <span
            className={
              isInStock
                ? "stock-status in-stock"
                : "stock-status out-of-stock"
            }
          >
            {isInStock
              ? `Stokta ${product.stockQuantity} adet`
              : "Stokta yok"}
          </span>
        </div>

        <div className="card-actions">
          <button
            className="add-cart-button"
            type="button"
            disabled={!isInStock || reachedStockLimit}
            onClick={() => addToCart(product)}
          >
            {!isInStock
              ? "Tükendi"
              : reachedStockLimit
                ? `Sepette (${cartItem.quantity})`
                : cartItem
                  ? `Sepete ekle (${cartItem.quantity})`
                  : "Sepete ekle"}
          </button>

          <button
            className="details-button secondary-button"
            type="button"
            onClick={() => onSelectDetails(product.id)}
          >
            İncele
          </button>
        </div>
      </div>
    </article>
  );
}
