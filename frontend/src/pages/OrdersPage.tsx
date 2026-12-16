import { useEffect, useState } from "react";
import {
  getOrderById,
  getOrders,
  updateOrderStatus,
  type OrderFulfillmentStatus,
} from "../api/orders";
import { useAuth } from "../context/auth-context";
import type { OrderDetail } from "../types/order";
import { formatDate, formatPrice } from "../utils/formatters";
import { getProductVisual } from "../utils/productVisuals";

type OrdersPageProps = {
  onBackToCatalog: () => void;
  onSelectProduct: (productId: string) => void;
  onRequireAuth: () => void;
};

const TRACKING_STEPS = [
  { key: "Confirmed", label: "Sipariş Onaylandı" },
  { key: "Preparing", label: "Hazırlanıyor" },
  { key: "Shipped", label: "Kargoya Verildi" },
  { key: "Delivered", label: "Teslim Edildi" },
] as const;

function getStatusLabel(status: string): string {
  switch (status) {
    case "Confirmed":
      return "Sipariş Onaylandı";
    case "Preparing":
      return "Hazırlanıyor";
    case "Shipped":
      return "Kargoya Verildi";
    case "Delivered":
      return "Teslim Edildi";
    case "Failed":
      return "Ödeme Reddedildi";
    case "Cancelled":
      return "İptal Edildi";
    default:
      return status;
  }
}

function getStepIndex(status: string): number {
  return TRACKING_STEPS.findIndex((step) => step.key === status);
}

export function OrdersPage({
  onBackToCatalog,
  onSelectProduct,
  onRequireAuth,
}: OrdersPageProps) {
  const { user, token } = useAuth();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    async function loadOrdersWithItems() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const paged = await getOrders({
          token: token!,
          page: 1,
          pageSize: 25,
          signal: controller.signal,
        });

        const details = await Promise.all(
          paged.items.map((summary) =>
            getOrderById(summary.id, token!, controller.signal),
          ),
        );

        setOrders(details);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setErrorMessage(
          error instanceof Error ? error.message : "Siparişler yüklenemedi.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadOrdersWithItems();

    return () => controller.abort();
  }, [token, refreshTick]);

  async function handleAdvanceStatus(
    orderId: string,
    nextStatus: OrderFulfillmentStatus,
  ) {
    if (!token) {
      return;
    }

    setUpdatingOrderId(orderId);
    setErrorMessage("");

    try {
      const updated = await updateOrderStatus(orderId, nextStatus, token);
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? updated : order)),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Sipariş durumu güncellenemedi.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  if (!user || !token) {
    return (
      <section className="page-shell">
        <div className="empty-page-card">
          <h2>Siparişlerinizi görmek için giriş yapın</h2>
          <p>
            Sipariş ettiğiniz ürünleri ve canlı kargo durumunu buradan takip
            edebilirsiniz.
          </p>
          <button
            type="button"
            className="add-cart-button"
            onClick={onRequireAuth}
          >
            Giriş Yap / Üye Ol
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell">
      <div className="page-top-bar">
        <div>
          <p className="eyebrow">SİPARİŞ & KARGO TAKİBİ</p>
          <h1 className="page-heading">
            {user.role === "Admin"
              ? "Tüm Siparişler & Kargo Yönetimi"
              : "Siparişlerim"}
          </h1>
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

      {isLoading && <p className="message">Siparişleriniz yükleniyor...</p>}

      {errorMessage && (
        <p className="message error-message" role="alert">
          {errorMessage}
        </p>
      )}

      {!isLoading && !errorMessage && orders.length === 0 && (
        <div className="empty-page-card">
          <h2>Henüz siparişiniz bulunmuyor</h2>
          <p>İlk siparişinizi oluşturduğunuzda kargo adımları burada görünecek.</p>
          <button
            type="button"
            className="add-cart-button"
            onClick={onBackToCatalog}
          >
            Alışverişe Başla
          </button>
        </div>
      )}

      {!isLoading && orders.length > 0 && (
        <div className="orders-page-list">
          {orders.map((order) => {
            const stepIndex = getStepIndex(order.status);
            const isFailedOrCancelled =
              order.status === "Failed" || order.status === "Cancelled";
            const isUpdating = updatingOrderId === order.id;

            return (
              <article className="order-full-card" key={order.id}>
                <div className="order-full-header">
                  <div className="order-header-meta">
                    <div>
                      <small>Sipariş Tarihi</small>
                      <strong>{formatDate(order.createdAtUtc)}</strong>
                    </div>
                    <div>
                      <small>Sipariş No</small>
                      <strong className="order-id-short">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </strong>
                    </div>
                    <div>
                      <small>Toplam Tutar</small>
                      <strong>{formatPrice(order.totalAmount)}</strong>
                    </div>
                    {order.paymentReference && (
                      <div>
                        <small>Ödeme Referansı</small>
                        <strong>{order.paymentReference}</strong>
                      </div>
                    )}
                  </div>

                  <span
                    className={
                      isFailedOrCancelled
                        ? "order-status-badge status-failed"
                        : "order-status-badge status-confirmed"
                    }
                  >
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                {!isFailedOrCancelled ? (
                  <div className="tracking-stepper" aria-label="Kargo durumu">
                    {TRACKING_STEPS.map((step, index) => {
                      const isDone = stepIndex >= index;
                      const isCurrent = stepIndex === index;
                      return (
                        <div
                          key={step.key}
                          className={
                            isCurrent
                              ? "tracking-step current"
                              : isDone
                                ? "tracking-step done"
                                : "tracking-step"
                          }
                        >
                          <span className="tracking-dot">
                            {isDone ? "✓" : index + 1}
                          </span>
                          <span className="tracking-label">{step.label}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="order-failed-strip">
                    {order.status === "Failed"
                      ? "Ödeme reddedildiği için rezerve edilen stoklar otomatik iade edildi."
                      : "Bu sipariş iptal edildi."}
                  </div>
                )}

                <div className="order-products-list">
                  {order.items.map((item) => {
                    const visual = getProductVisual({
                      sku: "",
                      name: item.productName,
                    });
                    return (
                      <div className="order-product-row" key={item.productId}>
                        <div
                          className="order-product-thumb clickable-visual"
                          onClick={() => onSelectProduct(item.productId)}
                        >
                          {visual.image ? (
                            <img src={visual.image} alt={item.productName} />
                          ) : (
                            <span>OF</span>
                          )}
                        </div>

                        <div className="order-product-info">
                          <button
                            type="button"
                            className="product-title-button"
                            onClick={() => onSelectProduct(item.productId)}
                          >
                            <strong>{item.productName}</strong>
                          </button>
                          <small>
                            {item.quantity} adet × {formatPrice(item.unitPrice)}
                          </small>
                        </div>

                        <strong className="order-product-total">
                          {formatPrice(item.lineTotal)}
                        </strong>
                      </div>
                    );
                  })}
                </div>

                {user.role === "Admin" && !isFailedOrCancelled && order.status !== "Delivered" && (
                  <div className="admin-order-actions">
                    <span>Kargo Durumunu Güncelle:</span>
                    {order.status === "Confirmed" && (
                      <button
                        type="button"
                        className="logout-button"
                        disabled={isUpdating}
                        onClick={() =>
                          void handleAdvanceStatus(order.id, "Preparing")
                        }
                      >
                        Hazırlanıyor Yap
                      </button>
                    )}
                    {(order.status === "Confirmed" ||
                      order.status === "Preparing") && (
                      <button
                        type="button"
                        className="admin-nav-button"
                        disabled={isUpdating}
                        onClick={() =>
                          void handleAdvanceStatus(order.id, "Shipped")
                        }
                      >
                        Kargoya Verildi Yap
                      </button>
                    )}
                    <button
                      type="button"
                      className="logout-button deliver-btn"
                      disabled={isUpdating}
                      onClick={() =>
                        void handleAdvanceStatus(order.id, "Delivered")
                      }
                    >
                      Teslim Edildi Yap
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
