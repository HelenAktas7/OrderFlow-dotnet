using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.UnitTests;

public sealed class ProductTests
{
    [Fact]
    public void ReserveStock_WhenStockIsAvailable_DecreasesStock()
    {
        var product = new Product(
            "KB-001",
            "Mekanik Klavye",
            2599.90m,
            stockQuantity: 5);

        product.ReserveStock(2);

        Assert.Equal(3, product.StockQuantity);
    }

    [Fact]
    public void ReserveStock_WhenStockIsInsufficient_ThrowsAndKeepsStockUnchanged()
    {
        var product = new Product(
            "KB-002",
            "Oyuncu Klavyesi",
            1999.90m,
            stockQuantity: 1);

        var exception = Assert.Throws<InsufficientStockException>(
            () => product.ReserveStock(2));

        Assert.Equal(2, exception.RequestedQuantity);
        Assert.Equal(1, exception.AvailableQuantity);
        Assert.Equal(1, product.StockQuantity);
    }
}