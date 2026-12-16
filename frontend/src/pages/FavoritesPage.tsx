import { ProductCard } from "../components/ProductCard";
import { useFavorites } from "../context/favorites-context";
import type { Product } from "../types/product";

type FavoritesPageProps = {
  allProducts: Product[];
  onBackToCatalog: () => void;
  onSelectProduct: (productId: string) => void;
};

export function FavoritesPage({
  allProducts,
  onBackToCatalog,
  onSelectProduct,
}: FavoritesPageProps) {
  const { favoriteIds } = useFavorites();
  const favoriteProducts = allProducts.filter((product) =>
    favoriteIds.includes(product.id),
  );

  return (
    <section className="page-shell">
      <div className="page-top-bar">
        <div>
          <p className="eyebrow">BEĞENDİĞİN ÜRÜNLER</p>
          <h1 className="page-heading">
            Favorilerim ({favoriteProducts.length})
          </h1>
        </div>
        <button
          type="button"
          className="logout-button"
          onClick={onBackToCatalog}
        >
          ← Mağazaya Dön
        </button>
      </div>

      {favoriteProducts.length === 0 ? (
        <div className="empty-page-card">
          <h2>Favori listeniz henüz boş</h2>
          <p>
            Beğendiğiniz ürünlerdeki kalp simgesine tıklayarak buraya
            kaydedebilir, fiyatlarını kolayca takip edebilirsiniz.
          </p>
          <button
            type="button"
            className="add-cart-button"
            onClick={onBackToCatalog}
          >
            Ürünleri İncele
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {favoriteProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectDetails={onSelectProduct}
            />
          ))}
        </div>
      )}
    </section>
  );
}
