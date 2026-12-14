using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Abstractions;
using OrderFlow.Domain.Entities;

namespace OrderFlow.Infrastructure.Persistence;

public sealed class UserRepository : IUserRepository
{
    private readonly OrderFlowDbContext _db;

    public UserRepository(OrderFlowDbContext db) => _db = db;

    public Task<User?> GetByEmailAsync(
        string email,
        CancellationToken cancellationToken = default)
        => _db.Users.FirstOrDefaultAsync(
            x => x.Email == email,
            cancellationToken);

    public Task<User?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
        => _db.Users.FirstOrDefaultAsync(
            x => x.Id == id,
            cancellationToken);

    public async Task AddAsync(
        User user,
        CancellationToken cancellationToken = default)
        => await _db.Users.AddAsync(user, cancellationToken);
}

public sealed class ProductRepository : IProductRepository
{
    private readonly OrderFlowDbContext _db;

    public ProductRepository(OrderFlowDbContext db) => _db = db;

    public Task<Product?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
        => _db.Products.FirstOrDefaultAsync(
            x => x.Id == id,
            cancellationToken);

    public Task<Product?> GetBySkuAsync(
        string sku,
        CancellationToken cancellationToken = default)
        => _db.Products.FirstOrDefaultAsync(
            x => x.Sku == sku,
            cancellationToken);

    public async Task AddAsync(
        Product product,
        CancellationToken cancellationToken = default)
        => await _db.Products.AddAsync(product, cancellationToken);
}

public sealed class OrderRepository : IOrderRepository
{
    private readonly OrderFlowDbContext _db;

    public OrderRepository(OrderFlowDbContext db) => _db = db;

    public Task<Order?> GetByIdWithItemsAsync(
        Guid id,
        CancellationToken cancellationToken = default)
        => _db.Orders
            .Include(order => order.Items)
            .FirstOrDefaultAsync(order => order.Id == id, cancellationToken);

    public async Task AddAsync(
        Order order,
        CancellationToken cancellationToken = default)
        => await _db.Orders.AddAsync(order, cancellationToken);

    public async Task AddOutboxMessageAsync(
        OutboxMessage message,
        CancellationToken cancellationToken = default)
        => await _db.OutboxMessages.AddAsync(message, cancellationToken);
}

public sealed class IdempotencyRepository : IIdempotencyRepository
{
    private readonly OrderFlowDbContext _db;

    public IdempotencyRepository(OrderFlowDbContext db) => _db = db;

    public Task<IdempotencyRecord?> GetAsync(
        string key,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return _db.IdempotencyRecords
            .FromSqlInterpolated($"""
                SELECT *
                FROM [IdempotencyRecords] WITH (UPDLOCK, HOLDLOCK)
                WHERE [Key] = {key} AND [UserId] = {userId}
                """)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task AddAsync(
        IdempotencyRecord record,
        CancellationToken cancellationToken = default)
        => await _db.IdempotencyRecords.AddAsync(record, cancellationToken);
}