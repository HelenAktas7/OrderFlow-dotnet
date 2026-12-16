import { useState } from "react";

export type FilterOption = {
  label: string;
  count: number;
};

type FilterSidebarProps = {
  subCategories: FilterOption[];
  selectedSubCategories: string[];
  onToggleSubCategory: (subCategory: string) => void;
  brands: FilterOption[];
  selectedBrands: string[];
  onToggleBrand: (brand: string) => void;
  minPrice: string;
  maxPrice: string;
  onMinPriceChange: (value: string) => void;
  onMaxPriceChange: (value: string) => void;
  onlyInStock: boolean;
  onOnlyInStockChange: (value: boolean) => void;
  onlyDiscounted: boolean;
  onOnlyDiscountedChange: (value: boolean) => void;
  onlyBestSellers: boolean;
  onOnlyBestSellersChange: (value: boolean) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
};

const PRICE_PRESETS = [
  { label: "3.000 ₺ altı", min: "", max: "3000" },
  { label: "3.000 ₺ – 10.000 ₺", min: "3000", max: "10000" },
  { label: "10.000 ₺ – 30.000 ₺", min: "10000", max: "30000" },
  { label: "30.000 ₺ üzeri", min: "30000", max: "" },
];

export function FilterSidebar({
  subCategories,
  selectedSubCategories,
  onToggleSubCategory,
  brands,
  selectedBrands,
  onToggleBrand,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  onlyInStock,
  onOnlyInStockChange,
  onlyDiscounted,
  onOnlyDiscountedChange,
  onlyBestSellers,
  onOnlyBestSellersChange,
  hasActiveFilters,
  onClearFilters,
}: FilterSidebarProps) {
  const [openGroups, setOpenGroups] = useState({
    subCategories: true,
    brands: true,
    price: true,
    quick: true,
  });

  function toggleGroup(group: keyof typeof openGroups) {
    setOpenGroups((current) => ({ ...current, [group]: !current[group] }));
  }

  return (
    <aside className="filter-sidebar" aria-label="Ürün filtreleri">
      <div className="filter-sidebar-header">
        <h3>Filtreler</h3>
        {hasActiveFilters && (
          <button
            type="button"
            className="filter-clear-btn"
            onClick={onClearFilters}
          >
            Temizle
          </button>
        )}
      </div>

      <div className="filter-group">
        <button
          type="button"
          className="filter-group-toggle"
          onClick={() => toggleGroup("subCategories")}
        >
          <span>Alt Kategoriler</span>
          <span className="toggle-circle">
            {openGroups.subCategories ? "−" : "+"}
          </span>
        </button>

        {openGroups.subCategories && (
          <div className="filter-options-list">
            {subCategories.map((option) => (
              <label className="filter-checkbox" key={option.label}>
                <input
                  type="checkbox"
                  checked={selectedSubCategories.includes(option.label)}
                  onChange={() => onToggleSubCategory(option.label)}
                />
                <span>
                  {option.label}{" "}
                  <small className="filter-count">({option.count})</small>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="filter-group">
        <button
          type="button"
          className="filter-group-toggle"
          onClick={() => toggleGroup("brands")}
        >
          <span>Marka</span>
          <span className="toggle-circle">{openGroups.brands ? "−" : "+"}</span>
        </button>

        {openGroups.brands && (
          <div className="filter-options-list">
            {brands.map((option) => (
              <label className="filter-checkbox" key={option.label}>
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(option.label)}
                  onChange={() => onToggleBrand(option.label)}
                />
                <span>
                  {option.label}{" "}
                  <small className="filter-count">({option.count})</small>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="filter-group">
        <button
          type="button"
          className="filter-group-toggle"
          onClick={() => toggleGroup("price")}
        >
          <span>Fiyat Aralığı (TL)</span>
          <span className="toggle-circle">{openGroups.price ? "−" : "+"}</span>
        </button>

        {openGroups.price && (
          <div className="price-filter-body">
            <div className="price-inputs">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => onMinPriceChange(e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => onMaxPriceChange(e.target.value)}
              />
            </div>

            <div className="price-presets">
              {PRICE_PRESETS.map((preset) => {
                const isActive =
                  minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className={
                      isActive ? "price-preset-btn active" : "price-preset-btn"
                    }
                    onClick={() => {
                      onMinPriceChange(isActive ? "" : preset.min);
                      onMaxPriceChange(isActive ? "" : preset.max);
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="filter-group">
        <button
          type="button"
          className="filter-group-toggle"
          onClick={() => toggleGroup("quick")}
        >
          <span>Öne Çıkanlar</span>
          <span className="toggle-circle">{openGroups.quick ? "−" : "+"}</span>
        </button>

        {openGroups.quick && (
          <div className="filter-options-list">
            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => onOnlyInStockChange(e.target.checked)}
              />
              <span>Sadece Stokta Olanlar</span>
            </label>
            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={onlyDiscounted}
                onChange={(e) => onOnlyDiscountedChange(e.target.checked)}
              />
              <span>Sadece İndirimdekiler</span>
            </label>
            <label className="filter-checkbox">
              <input
                type="checkbox"
                checked={onlyBestSellers}
                onChange={(e) => onOnlyBestSellersChange(e.target.checked)}
              />
              <span>Sadece Çok Satanlar</span>
            </label>
          </div>
        )}
      </div>
    </aside>
  );
}
