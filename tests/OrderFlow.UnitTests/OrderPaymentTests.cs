using FluentAssertions;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.UnitTests;

public sealed class OrderPaymentTests
{
    [Fact]
    public void Confirm_WhenPaymentSucceeded_ConfirmsOrder()
    {
        // Arrange
        var order = CreateOrderWithItem();

        // Act
        order.MarkPaymentSucceeded("SIM-TEST-123");
        order.Confirm();

        // Assert
        order.Status.Should().Be(OrderStatus.Confirmed);
        order.PaymentStatus.Should().Be(PaymentStatus.Succeeded);
        order.PaymentReference.Should().Be("SIM-TEST-123");
    }

    [Fact]
    public void MarkPaymentFailed_SetsOrderAndPaymentAsFailed()
    {
        // Arrange
        var order = CreateOrderWithItem();

        // Act
        order.MarkPaymentFailed("Simüle ödeme reddedildi.");

        // Assert
        order.Status.Should().Be(OrderStatus.Failed);
        order.PaymentStatus.Should().Be(PaymentStatus.Failed);
        order.PaymentFailureReason.Should().Be("Simüle ödeme reddedildi.");
    }

    [Fact]
    public void Confirm_WhenPaymentIsNotSuccessful_ThrowsDomainException()
    {
        // Arrange
        var order = CreateOrderWithItem();

        // Act
        Action confirm = () => order.Confirm();

        // Assert
        confirm.Should()
            .Throw<DomainException>()
            .Which.Code.Should()
            .Be("PAYMENT_NOT_SUCCEEDED");
    }

    private static Order CreateOrderWithItem()
    {
        var order = new Order(Guid.NewGuid(), "unit-test-payment-key");
        var product = new Product(
            "KB-TEST-01",
            "Test klavyesi",
            1500m,
            stockQuantity: 5);

        order.AddItem(product, quantity: 1);

        return order;
    }
}