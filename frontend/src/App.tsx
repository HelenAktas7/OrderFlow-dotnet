import { useEffect, useMemo, useState, type FormEvent } from "react";
import "./App.css";
import { getProducts } from "./api/products";
import { AuthModal } from "./components/AuthModal";
import { FilterSidebar } from "./components/FilterSidebar";
import {
  Header,
  type AppView,
  type CatalogQuickTab,
} from "./components/Header";
import { ProductCard } from "./components/ProductCard";
import { useCart } from "./context/cart-context";
import { AdminPage } from "./pages/AdminPage";
import { CartPage } from "./pages/CartPage";
import { FavoritesPage } from "./pages/FavoritesPage";
import { OrdersPage } from "./pages/OrdersPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import type { Product } from "./types/product";
import {
  getProductVisual,
  type MainCategory,
} from "./utils/productVisuals";

const PAGE_SIZE = 8;

type SortOption =
  | "recommended"
  | "bestsellers"
  | "price-asc"
  | "price-desc"
  | "discount";

function App() {
  const { totalItems } = useCart();

  const [activeView, setActiveView] = useState<AppView>("catalog");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [catalogVersion, setCatalogVersion] = useState(0);

  // Arama, kategori & filtre state'leri
  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<MainCategory | null>(
    null,
  );
  const [activeQuickTab, setActiveQuickTab] = useState<CatalogQuickTab>("all");
  const [selectedSubCategories, setSelectedSubCategories] = useState<string[]>(
    [],
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [onlyBestSellers, setOnlyBestSellers] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCatalog() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await getProducts({
          page: 1,
          pageSize: 100,
          search: submittedSearch || undefined,
          signal: controller.signal,
        });

        setAllProducts(result.items);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        const detail =
          error instanceof Error ? error.message : "Bilinmeyen bir hata oluştu.";
        setErrorMessage(
          `Ürünler yüklenemedi. API'nin çalıştığını ve CORS ayarını kontrol et. ${detail}`,
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadCatalog();

    return () => controller.abort();
  }, [submittedSearch, catalogVersion]);

  const enrichedProducts = useMemo(
    () =>
      allProducts.map((product) => ({
        product,
        meta: getProductVisual(product),
      })),
    [allProducts],
  );

  // Kategori kapsamındaki ürünler (sidebar sayaçları buna göre hesaplanır)
  const categoryScoped = useMemo(() => {
    if (!activeCategory) {
      return enrichedProducts;
    }
    return enrichedProducts.filter(
      (entry) => entry.meta.category === activeCategory,
    );
  }, [enrichedProducts, activeCategory]);

  const subCategoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of categoryScoped) {
      counts.set(
        entry.meta.subCategory,
        (counts.get(entry.meta.subCategory) ?? 0) + 1,
      );
    }
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [categoryScoped]);

  const brandOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of categoryScoped) {
      counts.set(entry.meta.brand, (counts.get(entry.meta.brand) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [categoryScoped]);

  const filteredProducts = useMemo(() => {
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const matched = categoryScoped.filter(({ product, meta }) => {
      if (activeQuickTab === "bestsellers" && !meta.isBestSeller) {
        return false;
      }
      if (activeQuickTab === "discounts" && meta.discountPercent <= 0) {
        return false;
      }
      if (
        selectedSubCategories.length > 0 &&
        !selectedSubCategories.includes(meta.subCategory)
      ) {
        return false;
      }
      if (selectedBrands.length > 0 && !selectedBrands.includes(meta.brand)) {
        return false;
      }
      if (min !== null && !Number.isNaN(min) && product.price < min) {
        return false;
      }
      if (max !== null && !Number.isNaN(max) && product.price > max) {
        return false;
      }
      if (onlyInStock && product.stockQuantity <= 0) {
        return false;
      }
      if (onlyDiscounted && meta.discountPercent <= 0) {
        return false;
      }
      if (onlyBestSellers && !meta.isBestSeller) {
        return false;
      }
      return true;
    });

    const sorted = [...matched];
    switch (sortBy) {
      case "price-asc":
        sorted.sort((a, b) => a.product.price - b.product.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.product.price - a.product.price);
        break;
      case "bestsellers":
        sorted.sort(
          (a, b) =>
            Number(b.meta.isBestSeller) - Number(a.meta.isBestSeller) ||
            b.meta.reviewCount - a.meta.reviewCount,
        );
        break;
      case "discount":
        sorted.sort((a, b) => b.meta.discountPercent - a.meta.discountPercent);
        break;
      default:
        break;
    }

    return sorted.map((entry) => entry.product);
  }, [
    categoryScoped,
    activeQuickTab,
    selectedSubCategories,
    selectedBrands,
    minPrice,
    maxPrice,
    onlyInStock,
    onlyDiscounted,
    onlyBestSellers,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasActiveFilters =
    selectedSubCategories.length > 0 ||
    selectedBrands.length > 0 ||
    minPrice !== "" ||
    maxPrice !== "" ||
    onlyInStock ||
    onlyDiscounted ||
    onlyBestSellers ||
    activeQuickTab !== "all" ||
    submittedSearch !== "";

  const bestSellerShowcase = useMemo(
    () =>
      enrichedProducts
        .filter((entry) => entry.meta.isBestSeller)
        .slice(0, 4)
        .map((entry) => entry.product),
    [enrichedProducts],
  );

  function resetAllFilters() {
    setSelectedSubCategories([]);
    setSelectedBrands([]);
    setMinPrice("");
    setMaxPrice("");
    setOnlyInStock(false);
    setOnlyDiscounted(false);
    setOnlyBestSellers(false);
    setActiveQuickTab("all");
    setSearchInput("");
    setSubmittedSearch("");
    setPage(1);
  }

  function handleGoHome() {
    setActiveCategory(null);
    resetAllFilters();
    setActiveView("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelectCategory(category: MainCategory | null) {
    setActiveCategory(category);
    setActiveQuickTab("all");
    setSelectedSubCategories([]);
    setSelectedBrands([]);
    setPage(1);
    setActiveView("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSelectQuickTab(tab: CatalogQuickTab) {
    setActiveCategory(null);
    setActiveQuickTab(tab);
    setSelectedSubCategories([]);
    setSelectedBrands([]);
    setPage(1);
    setActiveView("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSubmittedSearch(searchInput.trim());
    setActiveView("catalog");
  }

  function handleOpenProduct(productId: string) {
    setSelectedProductId(productId);
    setActiveView("product");
  }

  function toggleSubCategory(subCategory: string) {
    setPage(1);
    setSelectedSubCategories((current) =>
      current.includes(subCategory)
        ? current.filter((item) => item !== subCategory)
        : [...current, subCategory],
    );
  }

  function toggleBrand(brand: string) {
    setPage(1);
    setSelectedBrands((current) =>
      current.includes(brand)
        ? current.filter((item) => item !== brand)
        : [...current, brand],
    );
  }

  const catalogTitle = submittedSearch
    ? `"${submittedSearch}" için arama sonuçları`
    : activeQuickTab === "bestsellers"
      ? "Çok Satan Teknoloji Ürünleri"
      : activeQuickTab === "discounts"
        ? "İndirimdeki Fırsat Ürünleri"
        : activeCategory
          ? `${activeCategory} Fiyatları ve Modelleri`
          : "Tüm Teknoloji Ürünleri";

  const showHomeShowcase =
    activeView === "catalog" &&
    !activeCategory &&
    !hasActiveFilters &&
    bestSellerShowcase.length > 0;

  return (
    <div className="store">
      <Header
        activeView={activeView}
        activeCategory={activeCategory}
        activeQuickTab={activeQuickTab}
        searchInput={searchInput}
        cartCount={totalItems}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={handleSearch}
        onGoHome={handleGoHome}
        onSelectCategory={handleSelectCategory}
        onSelectQuickTab={handleSelectQuickTab}
        onOpenFavorites={() => setActiveView("favorites")}
        onOpenCart={() => setActiveView("cart")}
        onOpenOrders={() => setActiveView("orders")}
        onOpenAdmin={() => setActiveView("admin")}
        onAuthClick={() => setIsAuthModalOpen(true)}
      />

      <main className="main-content">
        {activeView === "catalog" && (
          <>
            {!activeCategory && !hasActiveFilters && (
              <section className="hero">
                <div className="hero-content">
                  <p className="eyebrow">ORDERFLOW TEKNOLOJİ MAĞAZASI</p>
                  <h1>Evinden masana, ihtiyacın olan tüm teknoloji burada.</h1>
                  <p className="hero-description">
                    Kahve makineleri, XXL Airfryer, robot süpürge, 5G telefon,
                    4K QLED TV ve oyuncu ekipmanlarında aynı gün kargo.
                  </p>
                  <div className="hero-cta-row">
                    <button
                      type="button"
                      className="add-cart-button"
                      onClick={() => handleSelectQuickTab("discounts")}
                    >
                      İndirimdekileri Keşfet
                    </button>
                    <button
                      type="button"
                      className="hero-outline-btn"
                      onClick={() =>
                        handleSelectCategory("Elektrikli Ev Aletleri")
                      }
                    >
                      Elektrikli Ev Aletleri
                    </button>
                    <button
                      type="button"
                      className="hero-outline-btn"
                      onClick={() => handleSelectQuickTab("bestsellers")}
                    >
                      Çok Satanlar
                    </button>
                  </div>
                </div>
              </section>
            )}

            {showHomeShowcase && (
              <section className="showcase-section">
                <div className="showcase-header">
                  <div>
                    <p className="eyebrow">HAFTANIN YILDIZLARI</p>
                    <h2>Çok Satanlar</h2>
                  </div>
                  <button
                    type="button"
                    className="logout-button"
                    onClick={() => handleSelectQuickTab("bestsellers")}
                  >
                    Tümünü Gör →
                  </button>
                </div>
                <div className="product-grid showcase-grid">
                  {bestSellerShowcase.map((product) => (
                    <ProductCard
                      key={`showcase-${product.id}`}
                      product={product}
                      onSelectDetails={handleOpenProduct}
                    />
                  ))}
                </div>
              </section>
            )}

            <section className="catalog" aria-labelledby="catalog-title">
              <div className="catalog-heading">
                <div>
                  <p className="eyebrow">
                    {activeCategory ? activeCategory.toUpperCase() : "KATALOG"}
                  </p>
                  <h2 id="catalog-title">{catalogTitle}</h2>
                  {!isLoading && !errorMessage && (
                    <span className="product-count">
                      {filteredProducts.length} sonuç listeleniyor
                    </span>
                  )}
                </div>

                <div className="sort-control">
                  <label htmlFor="catalog-sort">Sırala:</label>
                  <select
                    id="catalog-sort"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortOption);
                      setPage(1);
                    }}
                  >
                    <option value="recommended">Önerilen</option>
                    <option value="bestsellers">Çok Satanlar</option>
                    <option value="discount">En Yüksek İndirim</option>
                    <option value="price-asc">Fiyat: Artan</option>
                    <option value="price-desc">Fiyat: Azalan</option>
                  </select>
                </div>
              </div>

              {isLoading && (
                <p className="message" aria-live="polite">
                  Ürünler yükleniyor...
                </p>
              )}

              {errorMessage && (
                <p className="message error-message" role="alert">
                  {errorMessage}
                </p>
              )}

              {!isLoading && !errorMessage && (
                <div className="catalog-layout">
                  <FilterSidebar
                    subCategories={subCategoryOptions}
                    selectedSubCategories={selectedSubCategories}
                    onToggleSubCategory={toggleSubCategory}
                    brands={brandOptions}
                    selectedBrands={selectedBrands}
                    onToggleBrand={toggleBrand}
                    minPrice={minPrice}
                    maxPrice={maxPrice}
                    onMinPriceChange={(val) => {
                      setMinPrice(val);
                      setPage(1);
                    }}
                    onMaxPriceChange={(val) => {
                      setMaxPrice(val);
                      setPage(1);
                    }}
                    onlyInStock={onlyInStock}
                    onOnlyInStockChange={(val) => {
                      setOnlyInStock(val);
                      setPage(1);
                    }}
                    onlyDiscounted={onlyDiscounted}
                    onOnlyDiscountedChange={(val) => {
                      setOnlyDiscounted(val);
                      setPage(1);
                    }}
                    onlyBestSellers={onlyBestSellers}
                    onOnlyBestSellersChange={(val) => {
                      setOnlyBestSellers(val);
                      setPage(1);
                    }}
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={resetAllFilters}
                  />

                  <div className="catalog-results">
                    {visibleProducts.length === 0 ? (
                      <div className="empty-page-card">
                        <h3>Seçtiğiniz filtrelere uygun ürün bulunamadı</h3>
                        <p>
                          Filtreleri temizleyerek tüm teknoloji ürünlerini
                          tekrar görebilirsiniz.
                        </p>
                        <button
                          type="button"
                          className="add-cart-button"
                          onClick={resetAllFilters}
                        >
                          Filtreleri Temizle
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="product-grid catalog-grid">
                          {visibleProducts.map((product) => (
                            <ProductCard
                              key={product.id}
                              product={product}
                              onSelectDetails={handleOpenProduct}
                            />
                          ))}
                        </div>

                        {totalPages > 1 && (
                          <nav className="pagination" aria-label="Sayfa gezintisi">
                            <button
                              type="button"
                              className="logout-button"
                              disabled={safePage <= 1}
                              onClick={() =>
                                setPage((current) => Math.max(1, current - 1))
                              }
                            >
                              ← Önceki
                            </button>

                            <div className="page-numbers">
                              {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1,
                              ).map((pageNum) => (
                                <button
                                  key={pageNum}
                                  type="button"
                                  className={
                                    pageNum === safePage
                                      ? "page-num-btn active"
                                      : "page-num-btn"
                                  }
                                  onClick={() => setPage(pageNum)}
                                >
                                  {pageNum}
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              className="logout-button"
                              disabled={safePage >= totalPages}
                              onClick={() =>
                                setPage((current) =>
                                  Math.min(totalPages, current + 1),
                                )
                              }
                            >
                              Sonraki →
                            </button>
                          </nav>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeView === "product" && selectedProductId && (
          <ProductDetailPage
            productId={selectedProductId}
            allProducts={allProducts}
            onBackToCatalog={() => setActiveView("catalog")}
            onSelectCategory={(cat) => handleSelectCategory(cat)}
            onSelectProduct={handleOpenProduct}
            onOpenCart={() => setActiveView("cart")}
          />
        )}

        {activeView === "cart" && (
          <CartPage
            onContinueShopping={() => setActiveView("catalog")}
            onSelectProduct={handleOpenProduct}
            onRequireAuth={() => setIsAuthModalOpen(true)}
            onOrderCompleted={() => setCatalogVersion((v) => v + 1)}
            onOpenOrders={() => setActiveView("orders")}
          />
        )}

        {activeView === "orders" && (
          <OrdersPage
            onBackToCatalog={() => setActiveView("catalog")}
            onSelectProduct={handleOpenProduct}
            onRequireAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeView === "favorites" && (
          <FavoritesPage
            allProducts={allProducts}
            onBackToCatalog={() => setActiveView("catalog")}
            onSelectProduct={handleOpenProduct}
          />
        )}

        {activeView === "admin" && (
          <AdminPage
            onBackToCatalog={() => setActiveView("catalog")}
            onOpenOrders={() => setActiveView("orders")}
            onCatalogChanged={() => setCatalogVersion((v) => v + 1)}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <strong>OrderFlow Elektronik</strong>
            <p>
              .NET 10 Clean Architecture · SQL Server · Redis · RabbitMQ ·
              Transactional Outbox · React + TypeScript
            </p>
          </div>
          <div className="footer-links">
            <button type="button" onClick={handleGoHome}>
              Mağaza
            </button>
            <button type="button" onClick={() => setActiveView("favorites")}>
              Favorilerim
            </button>
            <button type="button" onClick={() => setActiveView("cart")}>
              Sepetim
            </button>
            <button type="button" onClick={() => setActiveView("orders")}>
              Sipariş Takibi
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}

export default App;
