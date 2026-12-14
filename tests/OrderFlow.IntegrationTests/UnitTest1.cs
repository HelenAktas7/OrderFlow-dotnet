using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;
using OrderFlow.Infrastructure.Persistence;
using Testcontainers.MsSql;

namespace OrderFlow.IntegrationTests;

public sealed class OrderOutboxPersistenceTests : IAsyncLifetime
{
    private readonly MsSqlContainer _sqlServer =
        new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-latest")
            .Build();

    private DbContextOptions<OrderFlowDbContext> _dbOptions = null!;

    public async Task InitializeAsync()
    {
        await _sqlServer.StartAsync();

        var connectionString = new SqlConnectionStringBuilder(
            _sqlServer.GetConnectionString())
        {
            InitialCatalog = $"OrderFlowIntegration_{Guid.NewGuid():N}"
        }.ConnectionString;

        _dbOptions = new DbContextOptionsBuilder<OrderFlowDbContext>()
            .UseSqlServer(connectionString)
            .Options;

        await using var db = new OrderFlowDbContext(_dbOptions);
        await db.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        await _sqlServer.DisposeAsync();
    }

    [Fact]
    public async Task OrderAndOutbox_WhenSavedInSameTransaction_ArePersisted()
    {
        var product = new Product(
            "KB-INTEGRATION-01",
            "Entegrasyon test klavyesi",
            1500m,
            stockQuantity: 5);

        product.ReserveStock(1);

        var order = new Order(Guid.NewGuid(), "integration-outbox-key");
        order.AddItem(product, 1);
        order.MarkPaymentSucceeded("SIM-INTEGRATION-001");
        order.Confirm();

        var outboxMessage = new OutboxMessage(
            "OrderConfirmed",
            System.Text.Json.JsonSerializer.Serialize(new
            {
                OrderId = order.Id
            }));

        await using (var db = new OrderFlowDbContext(_dbOptions))
        {
            await using var transaction =
                await db.Database.BeginTransactionAsync();

            db.Products.Add(product);
            db.Orders.Add(order);
            db.OutboxMessages.Add(outboxMessage);

            await db.SaveChangesAsync();
            await transaction.CommitAsync();
        }

        await using var verifyDb = new OrderFlowDbContext(_dbOptions);

        var savedOrder = await verifyDb.Orders
            .AsNoTracking()
            .SingleAsync(x => x.Id == order.Id);

        var savedProduct = await verifyDb.Products
            .AsNoTracking()
            .SingleAsync(x => x.Id == product.Id);

        var savedOutboxMessage = await verifyDb.OutboxMessages
            .AsNoTracking()
            .SingleAsync(x => x.Id == outboxMessage.Id);

        Assert.Equal(OrderStatus.Confirmed, savedOrder.Status);
        Assert.Equal(PaymentStatus.Succeeded, savedOrder.PaymentStatus);
        Assert.Equal(4, savedProduct.StockQuantity);
        Assert.Equal("OrderConfirmed", savedOutboxMessage.EventType);
        Assert.Contains(order.Id.ToString(), savedOutboxMessage.PayloadJson);
        Assert.Null(savedOutboxMessage.ProcessedOnUtc);
    }
}