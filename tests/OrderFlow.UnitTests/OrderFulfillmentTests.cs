using FluentAssertions;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.UnitTests;

public sealed class OrderFulfillmentTests
{
    [Fact]
    public void UpdateFulfillmentStatus_ValidFlow_AdvancesThroughAllStages()
    {
        // Arrange
        var order = CreateConfirmedOrder();

        // Act & Assert
        order.UpdateFulfillmentStatus(OrderStatus.Preparing);
        order.Status.Should().Be(OrderStatus.Preparing);

        order.UpdateFulfillmentStatus(OrderStatus.Shipped);
        order.Status.Should().Be(OrderStatus.Shipped);

        order.UpdateFulfillmentStatus(OrderStatus.Delivered);
        order.Status.Should().Be(OrderStatus.Delivered);
    }

    [Fact]
    public void UpdateFulfillmentStatus_WhenOrderFailed_ThrowsDomainException()
    {
        // Arrange
        var order = CreatePendingOrder();
        order.MarkPaymentFailed("Ödeme reddedildi.");

        // Act
        Action act = () => order.UpdateFulfillmentStatus(OrderStatus.Shipped);

        // Assert
        act.Should()
            .Throw<DomainException>()
            .Which.Code.Should()
            .Be("INVALID_STATUS_TRANSITION");
    }
    [Fact]
    public void UpdateFulfillmentStatus_WhenAlreadyDelivered_CannotBeCancelled(){
        var order=CreateConfirmedOrder();
        order.UpdateFulfillmentStatus(OrderStatus.Shipped);
        order.UpdateFulfillmentStatus(OrderStatus.Delivered);

        Action act = () => order.UpdateFulfillmentStatus(OrderStatus.Cancelled);

        act.Should()
            .Throw<DomainException>()
            .Which.Code.Should()
            .Be("INVALID_STATUS_TRANSITION");
    }
   
    // Arrange: CreateConfirmedOrder() ile sipariş oluştur, sonra önce Shipped sonra Delivered yap.
    

    private static Order CreatePendingOrder()
    {
        var order = new Order(Guid.NewGuid(), "unit-test-fulfillment-key");
        var product = new Product(
            "OF-TEST-01",
            "Test Kahve Makinesi",
            5000m,
            stockQuantity: 10);

        order.AddItem(product, quantity: 1);
        return order;
    }

    private static Order CreateConfirmedOrder()
    {
        var order = CreatePendingOrder();
        order.MarkPaymentSucceeded("SIM-FULFILLMENT-01");
        order.Confirm();
        return order;
    }
}