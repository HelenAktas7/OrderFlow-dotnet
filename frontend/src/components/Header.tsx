import type { FormEvent } from "react";
import { useAuth } from "../context/auth-context";
import { useFavorites } from "../context/favorites-context";
import { MAIN_CATEGORIES, type MainCategory } from "../utils/productVisuals";

export type AppView =
  | "catalog"
  | "product"
  | "cart"
  | "orders"
  | "favorites"
  | "admin";

export type CatalogQuickTab = "all" | "bestsellers" | "discounts";

type HeaderProps = {
  activeView: AppView;
  activeCategory: MainCategory | null;
  activeQuickTab: CatalogQuickTab;
  searchInput: string;
  cartCount: number;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onGoHome: () => void;
  onSelectCategory: (category: MainCategory | null) => void;
  onSelectQuickTab: (tab: CatalogQuickTab) => void;
  onOpenFavorites: () => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onOpenAdmin: () => void;
  onAuthClick: () => void;
};

export function Header({
  activeView,
  activeCategory,
  activeQuickTab,
  searchInput,
  cartCount,
  onSearchInputChange,
  onSearchSubmit,
  onGoHome,
  onSelectCategory,
  onSelectQuickTab,
  onOpenFavorites,
  onOpenCart,
  onOpenOrders,
  onOpenAdmin,
  onAuthClick,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const { favoriteCount } = useFavorites();

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="topbar-inner">
          <span>
            OrderFlow Teknoloji · 1.500 TL üzeri Ücretsiz & Aynı Gün Kargo
          </span>
          <div className="topbar-links">
            {user && (
              <button type="button" onClick={onOpenOrders}>
                Sipariş Takibi
              </button>
            )}
            <span>2 Yıl Resmi Garanti</span>
          </div>
        </div>
      </div>

      <div className="main-header">
        <button
          type="button"
          className="brand brand-button"
          onClick={onGoHome}
          aria-label="OrderFlow ana sayfa"
        >
          <span className="brand-mark">O</span>
          <span>OrderFlow</span>
        </button>

        <form className="search-form" role="search" onSubmit={onSearchSubmit}>
          <label className="visually-hidden" htmlFor="product-search">
            Ürün, kategori veya marka ara
          </label>
          <input
            id="product-search"
            type="search"
            placeholder="Ürün, kategori veya marka ara (örn. kahve, airfryer, telefon...)"
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
          />
          <button type="submit" aria-label="Ara">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
          </button>
        </form>

        <div className="header-actions">
          <button
            className={
              activeView === "favorites"
                ? "header-action active-header-action"
                : "header-action"
            }
            type="button"
            onClick={onOpenFavorites}
          >
            <span className="cart-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20.4 4.8 13.5a4.8 4.8 0 0 1 6.8-6.8L12 7.2l.4-.5a4.8 4.8 0 0 1 6.8 6.8L12 20.4Z" />
              </svg>
              {favoriteCount > 0 && (
                <span className="cart-count fav-count">{favoriteCount}</span>
              )}
            </span>
            <span>
              <strong>Favorilerim</strong>
              <small>{favoriteCount} ürün</small>
            </span>
          </button>

          {user ? (
            <div className="user-menu">
              <div className="user-identity">
                <strong>{user.fullName}</strong>
                <small>
                  <span
                    className={
                      user.role === "Admin"
                        ? "role-badge role-admin"
                        : "role-badge"
                    }
                  >
                    {user.role === "Admin" ? "Admin" : "Müşteri"}
                  </span>
                </small>
              </div>

              {user.role === "Admin" && (
                <button
                  className={
                    activeView === "admin"
                      ? "admin-nav-button active-pill-nav"
                      : "admin-nav-button"
                  }
                  type="button"
                  onClick={onOpenAdmin}
                >
                  Admin Paneli
                </button>
              )}

              <button
                className={
                  activeView === "orders"
                    ? "logout-button active-outline-nav"
                    : "logout-button"
                }
                type="button"
                onClick={onOpenOrders}
              >
                {user.role === "Admin" ? "Siparişler" : "Siparişlerim"}
              </button>

              <button className="logout-button" type="button" onClick={logout}>
                Çıkış
              </button>
            </div>
          ) : (
            <button
              className="header-action"
              type="button"
              onClick={onAuthClick}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              <span>
                <strong>Giriş Yap</strong>
                <small>Üye Ol</small>
              </span>
            </button>
          )}

          <button
            className={
              activeView === "cart"
                ? "header-action cart-action active-header-action"
                : "header-action cart-action"
            }
            type="button"
            aria-label={`Sepetim, ${cartCount} ürün`}
            onClick={onOpenCart}
          >
            <span className="cart-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 9H6" />
                <circle cx="10" cy="21" r="1" />
                <circle cx="18" cy="21" r="1" />
              </svg>
              <span className="cart-count">{cartCount}</span>
            </span>
            <span>
              <strong>Sepetim</strong>
              <small>{cartCount} ürün</small>
            </span>
          </button>
        </div>
      </div>

      <nav className="category-bar" aria-label="Ürün kategorileri">
        <div className="category-bar-inner">
          <div className="category-links">
            <button
              type="button"
              className={
                activeView === "catalog" &&
                activeCategory === null &&
                activeQuickTab === "all"
                  ? "cat-link cat-link-all active"
                  : "cat-link cat-link-all"
              }
              onClick={() => onSelectCategory(null)}
            >
              ☰ Tüm Ürünler
            </button>

            {MAIN_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={
                  activeView === "catalog" && activeCategory === category
                    ? "cat-link active"
                    : "cat-link"
                }
                onClick={() => onSelectCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="category-highlights">
            <button
              type="button"
              className={
                activeView === "catalog" && activeQuickTab === "bestsellers"
                  ? "cat-highlight highlight-bestseller active"
                  : "cat-highlight highlight-bestseller"
              }
              onClick={() => onSelectQuickTab("bestsellers")}
            >
              Çok Satanlar
            </button>
            <button
              type="button"
              className={
                activeView === "catalog" && activeQuickTab === "discounts"
                  ? "cat-highlight highlight-discount active"
                  : "cat-highlight highlight-discount"
              }
              onClick={() => onSelectQuickTab("discounts")}
            >
              İndirimdekiler
            </button>
            <button
              type="button"
              className={
                activeView === "favorites"
                  ? "cat-highlight highlight-fav active"
                  : "cat-highlight highlight-fav"
              }
              onClick={onOpenFavorites}
            >
              Favorilerim ({favoriteCount})
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
