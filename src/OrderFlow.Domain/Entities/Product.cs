using OrderFlow.Domain.Common;
using OrderFlow.Domain.Exceptions;
/*Rich Domain Model: Stok düşmeyi dışarıda değil ReserveStock() içinde yapar; stok yetersizse doğrudan hata fırlatır.
RowVersion (byte[]): MSSQL'de Optimistic Concurrency token'ıdır! İki kişi aynı ürünü aynı anda güncellerse MSSQL satır sürümünün değiştiğini fark edip çakışmayı yakalar.*/
namespace OrderFlow.Domain.Entities;

public sealed class Product : BaseEntity
{
    public string Sku { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public decimal Price { get; private set; }
    public int StockQuantity { get; private set; }
    public byte[] RowVersion { get; private set; } = [];

    private Product() { }

    public Product(string sku, string name, decimal price, int stockQuantity)
    {
        if (string.IsNullOrWhiteSpace(sku))
            throw new DomainException("INVALID_SKU", "SKU boş olamaz.");

        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("INVALID_PRODUCT_NAME", "Ürün adı boş olamaz.");

        if (price <= 0)
            throw new DomainException("INVALID_PRICE", "Ürün fiyatı 0'dan büyük olmalıdır.");

        if (stockQuantity < 0)
            throw new DomainException("INVALID_STOCK", "Stok negatif olamaz.");

        Sku = sku.Trim().ToUpperInvariant();
        Name = name.Trim();
        Price = price;
        StockQuantity = stockQuantity;
    }

    public void ReserveStock(int quantity)
    {
        if (quantity <= 0)
            throw new DomainException("INVALID_QUANTITY", "Miktar 0'dan büyük olmalıdır.");

        if (StockQuantity < quantity)
            throw new InsufficientStockException(Id, quantity, StockQuantity);

        StockQuantity -= quantity;
        Touch();
    }

    public void ReleaseStock(int quantity)
    {
        if (quantity <= 0)
            throw new DomainException("INVALID_QUANTITY", "İade miktarı 0'dan büyük olmalıdır.");

        StockQuantity += quantity;
        Touch();
    }

    public void UpdatePriceAndStock(decimal newPrice, int newStock)
    {
        if (newPrice <= 0)
            throw new DomainException("INVALID_PRICE", "Fiyat 0'dan büyük olmalıdır.");

        if (newStock < 0)
            throw new DomainException("INVALID_STOCK", "Stok negatif olamaz.");

        Price = newPrice;
        StockQuantity = newStock;
        Touch();
    }
}