namespace OrderFlow.Domain.Exceptions;

public sealed class InsufficientStockException : DomainException
{
    public Guid ProductId { get; }
    public int RequestedQuantity { get; }
    public int AvailableQuantity { get; }

    public InsufficientStockException(Guid productId, int requested, int available)
        : base(
            "INSUFFICIENT_STOCK",
            $"Ürün ({productId}) için yeterli stok yok. İstenen: {requested}, Mevcut: {available}.")
    {
        ProductId = productId;
        RequestedQuantity = requested;
        AvailableQuantity = available;
    }
}