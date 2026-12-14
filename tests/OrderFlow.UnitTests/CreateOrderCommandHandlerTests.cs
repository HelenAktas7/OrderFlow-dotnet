using FluentAssertions;
using Moq;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Application.Features.Orders;
using OrderFlow.Domain.Entities;

namespace OrderFlow.UnitTests;

public sealed class CreateOrderCommandHandlerTests
{
    [Fact]
    public async Task HandleAsync_WhenPaymentSucceeds_ConfirmsOrderAndAddsOutboxMessage()
    {
        var product = new Product(
            "KB-MOCK-01",
            "Test klavyesi",
            1500m,
            stockQuantity: 5);

        var userId = Guid.NewGuid();

        var command = new CreateOrderCommand(
            userId,
            "handler-success-key",
            "sim-approved",
            [new OrderItemRequest(product.Id, 1)]);

        var products = new Mock<IProductRepository>();
        products
            .Setup(repository => repository.GetByIdAsync(
                product.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(product);

        var orders = new Mock<IOrderRepository>();
        orders
            .Setup(repository => repository.AddAsync(
                It.IsAny<Order>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        orders
            .Setup(repository => repository.AddOutboxMessageAsync(
                It.IsAny<OutboxMessage>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var idempotency = new Mock<IIdempotencyRepository>();
        idempotency
            .Setup(repository => repository.GetAsync(
                command.IdempotencyKey,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((IdempotencyRecord?)null);
        idempotency
            .Setup(repository => repository.AddAsync(
                It.IsAny<IdempotencyRecord>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var unitOfWork = new Mock<IUnitOfWork>();
        unitOfWork
            .Setup(work => work.BeginTransactionAsync(
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new FakeUnitOfWorkTransaction());
        unitOfWork
            .Setup(work => work.SaveChangesAsync(
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        var cache = new Mock<ICacheService>();
        cache
            .Setup(service => service.RemoveAsync(
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var payment = new Mock<IPaymentService>();
        payment
            .Setup(service => service.ProcessAsync(
                1500m,
                "sim-approved",
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentResult(
                true,
                "SIM-UNIT-123",
                null));

        var handler = new CreateOrderCommandHandler(
            products.Object,
            orders.Object,
            idempotency.Object,
            unitOfWork.Object,
            cache.Object,
            payment.Object,
            new CreateOrderCommandValidator());

        var result = await handler.HandleAsync(command);

        result.Status.Should().Be("Confirmed");
        result.PaymentStatus.Should().Be("Succeeded");
        result.PaymentReference.Should().Be("SIM-UNIT-123");
        product.StockQuantity.Should().Be(4);

        orders.Verify(repository => repository.AddOutboxMessageAsync(
            It.Is<OutboxMessage>(message =>
                message.EventType == "OrderConfirmed"),
            It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task HandleAsync_WhenPaymentFails_RestoresStockAndDoesNotAddOutboxMessage()
    {
        var product = new Product(
            "KB-MOCK-02",
            "Test oyuncu klavyesi",
            1500m,
            stockQuantity: 5);

        var userId = Guid.NewGuid();

        var command = new CreateOrderCommand(
            userId,
            "handler-failure-key",
            "sim-declined",
            [new OrderItemRequest(product.Id, 1)]);

        var products = new Mock<IProductRepository>();
        products
            .Setup(repository => repository.GetByIdAsync(
                product.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(product);

        var orders = new Mock<IOrderRepository>();
        orders
            .Setup(repository => repository.AddAsync(
                It.IsAny<Order>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        orders
            .Setup(repository => repository.AddOutboxMessageAsync(
                It.IsAny<OutboxMessage>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var idempotency = new Mock<IIdempotencyRepository>();
        idempotency
            .Setup(repository => repository.GetAsync(
                command.IdempotencyKey,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((IdempotencyRecord?)null);
        idempotency
            .Setup(repository => repository.AddAsync(
                It.IsAny<IdempotencyRecord>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var unitOfWork = new Mock<IUnitOfWork>();
        unitOfWork
            .Setup(work => work.BeginTransactionAsync(
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new FakeUnitOfWorkTransaction());
        unitOfWork
            .Setup(work => work.SaveChangesAsync(
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        var cache = new Mock<ICacheService>();
        cache
            .Setup(service => service.RemoveAsync(
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var payment = new Mock<IPaymentService>();
        payment
            .Setup(service => service.ProcessAsync(
                1500m,
                "sim-declined",
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentResult(
                false,
                null,
                "Simüle ödeme reddedildi."));

        var handler = new CreateOrderCommandHandler(
            products.Object,
            orders.Object,
            idempotency.Object,
            unitOfWork.Object,
            cache.Object,
            payment.Object,
            new CreateOrderCommandValidator());

        var result = await handler.HandleAsync(command);

        result.Status.Should().Be("Failed");
        result.PaymentStatus.Should().Be("Failed");
        result.PaymentReference.Should().BeNull();
        product.StockQuantity.Should().Be(5);

        orders.Verify(repository => repository.AddOutboxMessageAsync(
            It.IsAny<OutboxMessage>(),
            It.IsAny<CancellationToken>()),
            Times.Never);
    }

    private sealed class FakeUnitOfWorkTransaction : IUnitOfWorkTransaction
    {
        public Task CommitAsync(
            CancellationToken cancellationToken = default)
        {
            return Task.CompletedTask;
        }

        public ValueTask DisposeAsync()
        {
            return ValueTask.CompletedTask;
        }
    }
}