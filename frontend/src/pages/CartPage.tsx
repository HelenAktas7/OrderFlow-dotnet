import { useRef, useState } from "react";
import { createOrder } from "../api/orders";
import { useAuth } from "../context/auth-context";
import { useCart } from "../context/cart-context";
import type { OrderDetail, PaymentSimulationToken } from "../types/order";
import { formatPrice } from "../utils/formatters";
import { getProductVisual } from "../utils/productVisuals";

const FREE_SHIPPING_THRESHOLD = 1500;
const SHIPPING_FEE = 89.9;

type CartPageProps = {
  onContinueShopping: () => void;
  onSelectProduct: (productId: string) => void;
  onRequireAuth: () => void;
  onOrderCompleted: () => void;
  onOpenOrders: () => void;
};

export function CartPage({
  onContinueShopping,
  onSelectProduct,
  onRequireAuth,
  onOrderCompleted,
  onOpenOrders,
}: CartPageProps) {
  const { user, token } = useAuth();
  const {
    items,
    totalItems,
    totalAmount,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const [simulationToken, setSimulationToken] =
    useState<PaymentSimulationToken>("sim-approved");
  const [deliveryAddress, setDeliveryAddress] = useState(
    "Kadıköy / İstanbul · Ev Adresi",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lastOrder, setLastOrder] = useState<OrderDetail | null>(null);
  const [lastIdempotencyKey, setLastIdempotencyKey] = useState("");

  const pendingAttemptRef = useRef<{ signature: string; key: string } | null>(
    null,
  );

  const isFreeShipping = totalAmount >= FREE_SHIPPING_THRESHOLD;
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - totalAmount,
  );

  async function handleCheckout() {
    if (!token || !user || items.length === 0) {
      return;
    }

    setErrorMessage("");
    setLastOrder(null);
    setIsSubmitting(true);

    const payload = {
      simulationToken,
      items: items.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
    };

    const signature = `${simulationToken}|${payload.items
      .map((item) => `${item.productId}:${item.quantity}`)
      .sort()
      .join(",")}`;

    let idempotencyKey: string;
    if (
      pendingAttemptRef.current &&
      pendingAttemptRef.current.signature === signature
    ) {
      idempotencyKey = pendingAttemptRef.current.key;
    } else {
      idempotencyKey = crypto.randomUUID();
      pendingAttemptRef.current = { signature, key: idempotencyKey };
    }

    setLastIdempotencyKey(idempotencyKey);

    try {
      const order = await createOrder({
        token,
        idempotencyKey,
        payload,
      });

      pendingAttemptRef.current = null;
      setLastOrder(order);

      if (order.paymentStatus === "Succeeded") {
        clearCart();
      }

      onOrderCompleted();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Sipariş oluşturulurken bir hata oluştu.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isPaymentSucceeded = lastOrder?.paymentStatus === "Succeeded";

  return (
    <section className="page-shell">
      <div className="page-top-bar">
        <div>
          <p className="eyebrow">ALIŞVERİŞ SEPETİ</p>
          <h1 className="page-heading">
            Sepetim {totalItems > 0 ? `(${totalItems} ürün)` : ""}
          </h1>
        </div>
        <button
          type="button"
          className="logout-button"
          onClick={onContinueShopping}
        >
          ← Alışverişe Devam Et
        </button>
      </div>

      {lastOrder && (
        <div
          className={
            isPaymentSucceeded
              ? "order-result order-result-success checkout-banner"
              : "order-result order-result-failed checkout-banner"
          }
        >
          <div>
            <strong>
              {isPaymentSucceeded
                ? "Siparişiniz başarıyla onaylandı!"
                : "Ödeme reddedildi — rezerve edilen stok iade edildi."}
            </strong>
            <p>
              Sipariş No: <strong>#{lastOrder.id.slice(0, 8)}</strong> (
              {lastOrder.id})
            </p>
            <p>
              Durum: <strong>{lastOrder.status}</strong> · Ödeme:{" "}
              <strong>{lastOrder.paymentStatus}</strong>
              {lastOrder.paymentReference
                ? ` · Referans: ${lastOrder.paymentReference}`
                : ""}
            </p>
            <p>
              Toplam Tutar: <strong>{formatPrice(lastOrder.totalAmount)}</strong>
            </p>
            {lastIdempotencyKey && (
              <p className="idempotency-caption">
                Idempotency-Key: {lastIdempotencyKey}
              </p>
            )}
          </div>

          <button
            type="button"
            className="admin-nav-button"
            onClick={onOpenOrders}
          >
            Siparişlerime Git & Kargoyu Takip Et →
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty-page-card">
          <h2>Sepetinizde henüz ürün yok</h2>
          <p>
            Teknoloji ürünlerini inceleyin, favorilerinizi seçin ve güvenle
            sipariş oluşturun.
          </p>
          <button
            type="button"
            className="add-cart-button"
            onClick={onContinueShopping}
          >
            Ürünleri Keşfet
          </button>
        </div>
      ) : (
        <div className="cart-page-grid">
          <div className="cart-page-items">
            <div className="shipping-progress-box">
              {isFreeShipping ? (
                <span>
                  ✓ <strong>Ücretsiz Kargo</strong> hakkı kazandınız!
                </span>
              ) : (
                <span>
                  Ücretsiz kargo için sepetinize{" "}
                  <strong>{formatPrice(remainingForFreeShipping)}</strong> daha
                  ekleyin.
                </span>
              )}
              <div className="shipping-bar-track">
                <div
                  className="shipping-bar-fill"
                  style={{
                    width: `${Math.min(100, (totalAmount / FREE_SHIPPING_THRESHOLD) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {items.map((item) => {
              const visual = getProductVisual(item.product);
              return (
                <article className="cart-page-card" key={item.product.id}>
                  <div
                    className="cart-thumb clickable-visual"
                    onClick={() => onSelectProduct(item.product.id)}
                  >
                    {visual.image ? (
                      <img src={visual.image} alt={item.product.name} />
                    ) : (
                      <span>OF</span>
                    )}
                  </div>

                  <div className="cart-page-info">
                    <span className="product-brand">
                      {visual.brand} · {visual.subCategory}
                    </span>
                    <button
                      type="button"
                      className="product-title-button"
                      onClick={() => onSelectProduct(item.product.id)}
                    >
                      <h3>{item.product.name}</h3>
                    </button>
                    <small className="cart-stock-note">
                      SKU: {item.product.sku} · Stokta {item.product.stockQuantity}{" "}
                      adet
                    </small>
                  </div>

                  <div className="cart-page-actions">
                    <strong className="cart-line-price">
                      {formatPrice(item.product.price * item.quantity)}
                    </strong>
                    <small className="cart-unit-price">
                      Birim: {formatPrice(item.product.price)}
                    </small>

                    <div className="cart-item-controls">
                      <button
                        type="button"
                        className="qty-button"
                        aria-label="Adeti azalt"
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <span className="qty-value">{item.quantity}</span>
                      <button
                        type="button"
                        className="qty-button"
                        aria-label="Adeti artır"
                        disabled={item.quantity >= item.product.stockQuantity}
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity + 1)
                        }
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="remove-button"
                        onClick={() => removeFromCart(item.product.id)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="cart-summary-card">
            <h2>Sipariş Özeti</h2>

            <div className="detail-row">
              <span>Ürünler Toplamı ({totalItems} adet)</span>
              <strong>{formatPrice(totalAmount)}</strong>
            </div>

            <div className="detail-row">
              <span>Kargo</span>
              <strong className={isFreeShipping ? "free-shipping-text" : ""}>
                {isFreeShipping ? "Ücretsiz" : formatPrice(SHIPPING_FEE)}
              </strong>
            </div>

            <div className="detail-row summary-grand-total">
              <span>Genel Toplam</span>
              <strong>{formatPrice(totalAmount)}</strong>
            </div>

            <label className="auth-field summary-address-field">
              <span>Teslimat Adresi</span>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Teslimat adresinizi yazın"
              />
            </label>

            <fieldset className="simulation-fieldset">
              <legend>Ödeme Sağlayıcısı Simülasyonu</legend>
              <label className="simulation-option">
                <input
                  type="radio"
                  name="simulationToken"
                  value="sim-approved"
                  checked={simulationToken === "sim-approved"}
                  onChange={() => setSimulationToken("sim-approved")}
                />
                <span>Onaylı Ödeme (sim-approved)</span>
              </label>

              <label className="simulation-option">
                <input
                  type="radio"
                  name="simulationToken"
                  value="sim-declined"
                  checked={simulationToken === "sim-declined"}
                  onChange={() => setSimulationToken("sim-declined")}
                />
                <span>Reddedilen Ödeme (sim-declined)</span>
              </label>
            </fieldset>

            {errorMessage && (
              <p className="message error-message" role="alert">
                {errorMessage}
              </p>
            )}

            {!user ? (
              <button
                type="button"
                className="details-button"
                onClick={onRequireAuth}
              >
                Sipariş vermek için Giriş Yap / Üye Ol
              </button>
            ) : user.role !== "Customer" ? (
              <p className="message">
                Sipariş oluşturma yalnızca Müşteri hesapları için açıktır.
                Admin hesabından çıkıp müşteri hesabıyla sipariş verebilirsiniz.
              </p>
            ) : (
              <button
                type="button"
                className="details-button checkout-button"
                disabled={isSubmitting}
                onClick={() => void handleCheckout()}
              >
                {isSubmitting ? "Sipariş İşleniyor..." : "Siparişi Tamamla"}
              </button>
            )}

            <p className="summary-security-note">
              🔒 Siparişler benzersiz <code>Idempotency-Key</code> ve stok
              rezervasyon korumasıyla işlenir.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
