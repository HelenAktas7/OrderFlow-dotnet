import { useEffect, useState } from "react";
import { getProductById } from "../api/products";
import { ProductCard } from "../components/ProductCard";
import { useCart } from "../context/cart-context";
import { useFavorites } from "../context/favorites-context";
import type { Product } from "../types/product";
import { formatDate, formatPrice } from "../utils/formatters";
import {
  getOriginalPrice,
  getProductVisual,
  type MainCategory,
} from "../utils/productVisuals";

type ProductDetailPageProps = {
  productId: string;
  allProducts: Product[];
  onBackToCatalog: () => void;
  onSelectCategory: (category: MainCategory) => void;
  onSelectProduct: (productId: string) => void;
  onOpenCart: () => void;
};

export function ProductDetailPage({
  productId,
  allProducts,
  onBackToCatalog,
  onSelectCategory,
  onSelectProduct,
  onOpenCart,
}: ProductDetailPageProps) {
  const { items, addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetail() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await getProductById(productId, controller.signal);
        setProduct(result);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Ürün ayrıntısı yüklenemedi.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDetail();
    window.scrollTo({ top: 0, behavior: "smooth" });

    return () => controller.abort();
  }, [productId]);

  if (isLoading) {
    return (
      <section className="page-shell">
        <p className="message">Ürün bilgileri yükleniyor...</p>
      </section>
    );
  }

  if (errorMessage || !product) {
    return (
      <section className="page-shell">
        <p className="message error-message" role="alert">
          {errorMessage || "Ürün bulunamadı."}
        </p>
        <button
          type="button"
          className="logout-button"
          onClick={onBackToCatalog}
        >
          ← Mağazaya Dön
        </button>
      </section>
    );
  }

  const visual = getProductVisual(product);
  const originalPrice = getOriginalPrice(product.price, visual.discountPercent);
  const cartItem = items.find((item) => item.product.id === product.id);
  const isInStock = product.stockQuantity > 0;
  const reachedStockLimit =
    cartItem !== undefined && cartItem.quantity >= product.stockQuantity;
  const favorited = isFavorite(product.id);

  const relatedProducts = allProducts
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        getProductVisual(candidate).category === visual.category,
    )
    .slice(0, 4);

  return (
    <section className="page-shell">
      <nav className="breadcrumb" aria-label="Sayfa yolu">
        <button type="button" onClick={onBackToCatalog}>
          Ana Sayfa
        </button>
        <span>/</span>
        <button type="button" onClick={() => onSelectCategory(visual.category)}>
          {visual.category}
        </button>
        <span>/</span>
        <strong>{visual.subCategory}</strong>
      </nav>

      <div className="detail-page-grid">
        <div className="detail-gallery-card">
          <div className="detail-gallery-frame">
            {visual.image ? (
              <img
                src={visual.image}
                alt={product.name}
                className="detail-gallery-image"
              />
            ) : (
              <span aria-hidden="true">OF</span>
            )}
            <div className="card-badges">
              {visual.discountPercent > 0 && (
                <span className="badge-discount">
                  %{visual.discountPercent} İndirim
                </span>
              )}
              {visual.isBestSeller && (
                <span className="badge-bestseller">Çok Satan</span>
              )}
            </div>
          </div>
        </div>

        <div className="detail-buy-card">
          <div className="detail-brand-line">
            <span className="product-brand">{visual.brand}</span>
            <span className="product-sku">SKU: {product.sku}</span>
          </div>

          <h1 className="detail-page-title">{product.name}</h1>

          <div className="detail-rating-bar">
            <span className="product-rating">
              ★ {visual.rating.toFixed(1)} · {visual.reviewCount} değerlendirme
            </span>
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

          <div className="detail-price-box">
            {visual.discountPercent > 0 && (
              <span className="original-price large-original-price">
                {formatPrice(originalPrice)}
              </span>
            )}
            <strong className="detail-page-price">
              {formatPrice(product.price)}
            </strong>
            <small className="installment-note">
              Peşin fiyatına 6 taksit ·{" "}
              {formatPrice(Math.round((product.price / 6) * 100) / 100)} / ay
            </small>
          </div>

          <div className="detail-cta-row">
            <button
              type="button"
              className="add-cart-button detail-primary-cta"
              disabled={!isInStock || reachedStockLimit}
              onClick={() => addToCart(product)}
            >
              {!isInStock
                ? "Tükendi"
                : reachedStockLimit
                  ? `Stok limiti sepette (${cartItem.quantity})`
                  : cartItem
                    ? `Sepete Ekle (${cartItem.quantity} adet sepette)`
                    : "Sepete Ekle"}
            </button>

            <button
              type="button"
              className={
                favorited
                  ? "favorite-cta-btn active"
                  : "favorite-cta-btn"
              }
              onClick={() => toggleFavorite(product.id)}
            >
              {favorited ? "♥ Favorilerde" : "♡ Favorile"}
            </button>
          </div>

          {cartItem && (
            <button
              type="button"
              className="details-button secondary-button go-cart-inline"
              onClick={onOpenCart}
            >
              Sepete Git ve Siparişi Tamamla →
            </button>
          )}

          <div className="trust-grid">
            <div className="trust-pill">
              <strong>Aynı Gün Kargo</strong>
              <small>16:00 öncesi siparişlerde</small>
            </div>
            <div className="trust-pill">
              <strong>2 Yıl Garanti</strong>
              <small>Resmi distribütör güvencesi</small>
            </div>
            <div className="trust-pill">
              <strong>Kolay İade</strong>
              <small>14 gün içinde ücretsiz</small>
            </div>
          </div>

          <div className="detail-specs-box">
            <h3>Öne Çıkan Özellikler</h3>
            <ul>
              {visual.specs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
            <p className="detail-date">
              Kataloğa eklenme: {formatDate(product.createdAtUtc)}
            </p>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="related-section">
          <h2>Benzer {visual.category} Ürünleri</h2>
          <div className="product-grid">
            {relatedProducts.map((related) => (
              <ProductCard
                key={related.id}
                product={related}
                onSelectDetails={onSelectProduct}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
