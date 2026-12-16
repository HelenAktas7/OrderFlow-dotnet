import { useEffect, useState, type FormEvent } from "react";
import { getSalesSummary } from "../api/admin";
import {
  getOrders,
  updateOrderStatus,
  type OrderFulfillmentStatus,
} from "../api/orders";
import { createProduct, getProducts, updateProduct } from "../api/products";
import { useAuth } from "../context/auth-context";
import type { OrderSummary, SalesSummary } from "../types/order";
import type { Product } from "../types/product";
import { formatDate, formatPrice } from "../utils/formatters";

type AdminPageProps = {
  onBackToCatalog: () => void;
  onOpenOrders: () => void;
  onCatalogChanged: () => void;
};

export function AdminPage({
  onBackToCatalog,
  onOpenOrders,
  onCatalogChanged,
}: AdminPageProps) {
  const { user, token } = useAuth();
  const isAdmin = user?.role === "Admin";

  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState("");
  const [createError, setCreateError] = useState("");

  const [editForm, setEditForm] = useState({
    productId: "",
    price: "",
    stockQuantity: "",
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !isAdmin) {
      return;
    }

    const controller = new AbortController();

    async function loadAdminData() {
      setIsLoading(true);
      setLoadError("");

      try {
        const [salesData, productPage, orderPage] = await Promise.all([
          getSalesSummary(token!, controller.signal),
          getProducts({ page: 1, pageSize: 100, signal: controller.signal }),
          getOrders({
            token: token!,
            page: 1,
            pageSize: 20,
            signal: controller.signal,
          }),
        ]);

        setSummary(salesData);
        setProducts(productPage.items);
        setOrders(orderPage.items);

        if (productPage.items.length > 0) {
          setEditForm((current) => {
            const matched =
              productPage.items.find((p) => p.id === current.productId) ??
              productPage.items[0];
            return {
              productId: matched.id,
              price: String(matched.price),
              stockQuantity: String(matched.stockQuantity),
            };
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setLoadError(
          error instanceof Error ? error.message : "Admin verileri yüklenemedi.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadAdminData();

    return () => controller.abort();
  }, [token, isAdmin, refreshTick]);

  if (!isAdmin) {
    return (
      <section className="page-shell">
        <div className="empty-page-card">
          <h2>Yetkisiz Erişim</h2>
          <p>Bu sayfa yalnızca Admin rolüne sahip hesaplar tarafından görüntülenebilir.</p>
          <button
            type="button"
            className="logout-button"
            onClick={onBackToCatalog}
          >
            ← Mağazaya Dön
          </button>
        </div>
      </section>
    );
  }

  function handleSelectEditProduct(productId: string) {
    setUpdateMessage("");
    setUpdateError("");

    const found = products.find((p) => p.id === productId);
    setEditForm({
      productId,
      price: found ? String(found.price) : "",
      stockQuantity: found ? String(found.stockQuantity) : "",
    });
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setCreateError("");
    setCreateMessage("");
    setIsCreating(true);

    try {
      const created = await createProduct(
        {
          sku: sku.trim(),
          name: name.trim(),
          price: Number(price),
          stockQuantity: Number(stockQuantity),
        },
        token,
      );

      setSku("");
      setName("");
      setPrice("");
      setStockQuantity("");
      setCreateMessage(`"${created.name}" kataloğa eklendi.`);
      setRefreshTick((v) => v + 1);
      onCatalogChanged();
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Ürün eklenemedi.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleUpdateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !editForm.productId) {
      return;
    }

    setUpdateError("");
    setUpdateMessage("");
    setIsUpdating(true);

    try {
      const updated = await updateProduct(
        editForm.productId,
        {
          price: Number(editForm.price),
          stockQuantity: Number(editForm.stockQuantity),
        },
        token,
      );

      setUpdateMessage(
        `"${updated.name}" güncellendi (Redis cache temizlendi).`,
      );
      setRefreshTick((v) => v + 1);
      onCatalogChanged();
    } catch (error) {
      setUpdateError(
        error instanceof Error ? error.message : "Ürün güncellenemedi.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleOrderStatus(
    orderId: string,
    status: OrderFulfillmentStatus,
  ) {
    if (!token) {
      return;
    }

    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, status, token);
      setRefreshTick((v) => v + 1);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Sipariş durumu güncellenemedi.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  return (
    <section className="page-shell">
      <div className="page-top-bar">
        <div>
          <p className="eyebrow">YÖNETİM MERKEZİ</p>
          <h1 className="page-heading">Admin Paneli</h1>
        </div>
        <div className="page-top-actions">
          <button
            type="button"
            className="logout-button"
            onClick={() => setRefreshTick((v) => v + 1)}
          >
            Yenile
          </button>
          <button
            type="button"
            className="logout-button"
            onClick={onBackToCatalog}
          >
            ← Mağazaya Dön
          </button>
        </div>
      </div>

      {isLoading && <p className="message">Admin verileri yükleniyor...</p>}

      {loadError && (
        <p className="message error-message" role="alert">
          {loadError}
        </p>
      )}

      {summary && (
        <div className="admin-section">
          <h2>Satış Özeti (Dapper Raporu)</h2>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Toplam Sipariş</span>
              <strong>{summary.totalOrders}</strong>
            </div>
            <div className="kpi-card">
              <span>Onaylı / Kargodaki Sipariş</span>
              <strong>{summary.confirmedOrders}</strong>
            </div>
            <div className="kpi-card">
              <span>Toplam Gelir</span>
              <strong>{formatPrice(summary.totalRevenue)}</strong>
            </div>
            <div className="kpi-card">
              <span>Ortalama Sipariş</span>
              <strong>{formatPrice(summary.averageOrderValue)}</strong>
            </div>
          </div>
        </div>
      )}

      <div className="admin-forms-grid">
        <form
          className="admin-form-card"
          onSubmit={(e) => void handleCreateProduct(e)}
        >
          <h3>Yeni Ürün Ekle</h3>

          <label className="auth-field">
            <span>SKU</span>
            <input
              type="text"
              required
              placeholder="Örn. OF-COFFEE-02"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
            />
          </label>

          <label className="auth-field">
            <span>Ürün Adı</span>
            <input
              type="text"
              required
              placeholder="Örn. Filtre Kahve Makinesi"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <div className="admin-row-two">
            <label className="auth-field">
              <span>Fiyat (TRY)</span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="4999.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>

            <label className="auth-field">
              <span>Stok</span>
              <input
                type="number"
                required
                min="0"
                step="1"
                placeholder="20"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
              />
            </label>
          </div>

          {createError && (
            <p className="message error-message" role="alert">
              {createError}
            </p>
          )}
          {createMessage && (
            <p className="message success-message">{createMessage}</p>
          )}

          <button
            type="submit"
            className="details-button auth-submit"
            disabled={isCreating}
          >
            {isCreating ? "Ekleniyor..." : "Ürünü Ekle"}
          </button>
        </form>

        <form
          className="admin-form-card"
          onSubmit={(e) => void handleUpdateProduct(e)}
        >
          <h3>Ürün Fiyat / Stok Güncelle</h3>

          <label className="auth-field">
            <span>Ürün Seç ({products.length} ürün)</span>
            <select
              value={editForm.productId}
              onChange={(e) => handleSelectEditProduct(e.target.value)}
              disabled={products.length === 0}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} — {product.name}
                </option>
              ))}
            </select>
          </label>

          <div className="admin-row-two">
            <label className="auth-field">
              <span>Yeni Fiyat (TRY)</span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={editForm.price}
                onChange={(e) =>
                  setEditForm((current) => ({
                    ...current,
                    price: e.target.value,
                  }))
                }
              />
            </label>

            <label className="auth-field">
              <span>Yeni Stok</span>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={editForm.stockQuantity}
                onChange={(e) =>
                  setEditForm((current) => ({
                    ...current,
                    stockQuantity: e.target.value,
                  }))
                }
              />
            </label>
          </div>

          {updateError && (
            <p className="message error-message" role="alert">
              {updateError}
            </p>
          )}
          {updateMessage && (
            <p className="message success-message">{updateMessage}</p>
          )}

          <button
            type="submit"
            className="details-button auth-submit"
            disabled={isUpdating || !editForm.productId}
          >
            {isUpdating ? "Güncelleniyor..." : "Güncelle"}
          </button>
        </form>
      </div>

      <div className="admin-section admin-orders-section">
        <div className="admin-orders-header">
          <h2>Son Siparişler & Kargo Yönetimi</h2>
          <button
            type="button"
            className="logout-button"
            onClick={onOpenOrders}
          >
            Detaylı Sipariş Sayfası →
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="message">Henüz sipariş yok.</p>
        ) : (
          <div className="admin-orders-table">
            {orders.map((order) => {
              const isTerminal =
                order.status === "Failed" ||
                order.status === "Cancelled" ||
                order.status === "Delivered";
              const busy = updatingOrderId === order.id;

              return (
                <div className="admin-order-row" key={order.id}>
                  <div>
                    <strong className="order-id-short">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </strong>
                    <small>{formatDate(order.createdAtUtc)}</small>
                  </div>
                  <strong>{formatPrice(order.totalAmount)}</strong>
                  <span
                    className={
                      order.status === "Failed" || order.status === "Cancelled"
                        ? "order-status-badge status-failed"
                        : "order-status-badge status-confirmed"
                    }
                  >
                    {order.status}
                  </span>

                  <div className="admin-row-buttons">
                    {!isTerminal && order.status === "Confirmed" && (
                      <button
                        type="button"
                        className="logout-button"
                        disabled={busy}
                        onClick={() =>
                          void handleOrderStatus(order.id, "Preparing")
                        }
                      >
                        Hazırlanıyor
                      </button>
                    )}
                    {!isTerminal &&
                      (order.status === "Confirmed" ||
                        order.status === "Preparing") && (
                        <button
                          type="button"
                          className="admin-nav-button"
                          disabled={busy}
                          onClick={() =>
                            void handleOrderStatus(order.id, "Shipped")
                          }
                        >
                          Kargoya Ver
                        </button>
                      )}
                    {!isTerminal && (
                      <button
                        type="button"
                        className="logout-button deliver-btn"
                        disabled={busy}
                        onClick={() =>
                          void handleOrderStatus(order.id, "Delivered")
                        }
                      >
                        Teslim Et
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
