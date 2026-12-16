using OrderFlow.Domain.Common;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

public sealed class Order : BaseEntity
{
    private readonly List<OrderItem> _items = [];

    public Guid UserId { get; private set; }
    public OrderStatus Status { get; private set; }
    public PaymentStatus PaymentStatus { get; private set; } = PaymentStatus.Pending;
    public string? PaymentReference { get; private set; }
    public string? PaymentFailureReason { get; private set; }
    public decimal TotalAmount { get; private set; }
    public string IdempotencyKey { get; private set; } = string.Empty;
    public IReadOnlyCollection<OrderItem> Items => _items.AsReadOnly();

    private Order() { }

    public Order(Guid userId, string idempotencyKey)
    {
        if (userId == Guid.Empty)
            throw new DomainException("INVALID_USER", "Kullanıcı bilgisi geçersiz.");

        if (string.IsNullOrWhiteSpace(idempotencyKey))
            throw new DomainException("MISSING_IDEMPOTENCY_KEY", "Idempotency-Key zorunludur.");

        UserId = userId;
        IdempotencyKey = idempotencyKey.Trim();
        Status = OrderStatus.Pending;
        PaymentStatus = PaymentStatus.Pending;
    }

    public void AddItem(Product product, int quantity)
    {
        if (Status != OrderStatus.Pending)
            throw new DomainException("ORDER_NOT_EDITABLE", "Yalnızca bekleyen siparişlere ürün eklenebilir.");

        var item = new OrderItem(Id, product.Id, product.Name, product.Price, quantity);
        _items.Add(item);
        TotalAmount = _items.Sum(i => i.LineTotal);
        Touch();
    }

    public void MarkPaymentSucceeded(string providerReference)
    {
        if (Status != OrderStatus.Pending || PaymentStatus != PaymentStatus.Pending)
            throw new DomainException("INVALID_PAYMENT_STATE", "Bu sipariş için ödeme sonucu zaten kaydedilmiş.");

        if (string.IsNullOrWhiteSpace(providerReference))
            throw new DomainException("INVALID_PAYMENT_REFERENCE", "Ödeme referansı boş olamaz.");

        PaymentStatus = PaymentStatus.Succeeded;
        PaymentReference = providerReference.Trim();
        Touch();
    }

    public void MarkPaymentFailed(string failureReason)
    {
        if (Status != OrderStatus.Pending || PaymentStatus != PaymentStatus.Pending)
            throw new DomainException("INVALID_PAYMENT_STATE", "Bu sipariş için ödeme sonucu zaten kaydedilmiş.");

        PaymentStatus = PaymentStatus.Failed;
        PaymentFailureReason = failureReason.Trim();
        Status = OrderStatus.Failed;
        Touch();
    }

    public void Confirm()
    {
        if (_items.Count == 0)
            throw new DomainException("EMPTY_ORDER", "Boş sipariş onaylanamaz.");

        if (Status != OrderStatus.Pending)
            throw new DomainException("INVALID_STATE", "Yalnızca bekleyen sipariş onaylanabilir.");

        if (PaymentStatus != PaymentStatus.Succeeded)
            throw new DomainException("PAYMENT_NOT_SUCCEEDED", "Ödeme başarılı olmadan sipariş onaylanamaz.");

        Status = OrderStatus.Confirmed;
        Touch();
    }

    public void Cancel()
    {
        if (Status == OrderStatus.Cancelled)
            return;

        Status = OrderStatus.Cancelled;
        Touch();
    }

    public void UpdateFulfillmentStatus(OrderStatus nextStatus)
    {
        if (Status == nextStatus)
            return;

        var isAllowed = (Status, nextStatus) switch
        {
            (OrderStatus.Confirmed, OrderStatus.Preparing or OrderStatus.Shipped or OrderStatus.Delivered or OrderStatus.Cancelled) => true,
            (OrderStatus.Preparing, OrderStatus.Shipped or OrderStatus.Delivered or OrderStatus.Cancelled) => true,
            (OrderStatus.Shipped, OrderStatus.Delivered) => true,
            _ => false
        };

        if (!isAllowed)
        {
            throw new DomainException(
                "INVALID_STATUS_TRANSITION",
                $"Sipariş durumu '{Status}' aşamasından '{nextStatus}' aşamasına geçirilemez.");
        }

        Status = nextStatus;
        Touch();
    }
}