using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;

namespace OrderFlow.Infrastructure.Persistence;

public sealed class ProductReadService : IProductReadService
{
    private readonly string _connectionString;
    private readonly ICacheService _cache;

    public ProductReadService(IConfiguration configuration, ICacheService cache)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection ayarlı değil.");
        _cache = cache;
    }

    public async Task<PagedResult<ProductDto>> GetProductsAsync(
        int page,
        int pageSize,
        string? search,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT COUNT(*)
            FROM Products
            WHERE (@Search IS NULL OR Name LIKE @SearchPattern OR Sku LIKE @SearchPattern);

            SELECT Id, Sku, Name, Price, StockQuantity, CreatedAtUtc
            FROM Products
            WHERE (@Search IS NULL OR Name LIKE @SearchPattern OR Sku LIKE @SearchPattern)
            ORDER BY CreatedAtUtc DESC
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
            """;

        var cleanSearch = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        var parameters = new
        {
            Search = cleanSearch,
            SearchPattern = cleanSearch is null ? null : $"%{cleanSearch}%",
            Offset = (page - 1) * pageSize,
            PageSize = pageSize
        };

        await using var connection = new SqlConnection(_connectionString);
        using var multi = await connection.QueryMultipleAsync(
            new CommandDefinition(sql, parameters, cancellationToken: cancellationToken));

        var totalCount = await multi.ReadSingleAsync<int>();
        var items = (await multi.ReadAsync<ProductDto>()).ToList();

        return new PagedResult<ProductDto>(items, totalCount, page, pageSize);
    }

    public async Task<ProductDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var cacheKey = $"product:{id}";
        var cached = await _cache.GetAsync<ProductDto>(cacheKey, cancellationToken);
        if (cached is not null)
            return cached;

        const string sql = """
            SELECT Id, Sku, Name, Price, StockQuantity, CreatedAtUtc
            FROM Products
            WHERE Id = @Id;
            """;

        await using var connection = new SqlConnection(_connectionString);
        var product = await connection.QuerySingleOrDefaultAsync<ProductDto>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken));

        if (product is not null)
            await _cache.SetAsync(cacheKey, product, TimeSpan.FromMinutes(5), cancellationToken);

        return product;
    }
}

public sealed class OrderReadService : IOrderReadService
{
    private readonly string _connectionString;

    public OrderReadService(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection ayarlı değil.");
    }
public async Task<PagedResult<OrderSummaryDto>> GetOrdersAsync(
    Guid requesterUserId,
    bool isAdmin,
    int page,
    int pageSize,
    CancellationToken cancellationToken = default)
{
    const string sql = """
        SELECT COUNT(*)
        FROM Orders
        WHERE (@IsAdmin = 1 OR UserId = @RequesterUserId);

        SELECT Id, Status, TotalAmount, CreatedAtUtc
        FROM Orders
        WHERE (@IsAdmin = 1 OR UserId = @RequesterUserId)
        ORDER BY CreatedAtUtc DESC
        OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
        """;

    var parameters = new
    {
        RequesterUserId = requesterUserId,
        IsAdmin = isAdmin ? 1 : 0,
        Offset = (page - 1) * pageSize,
        PageSize = pageSize
    };

    await using var connection = new SqlConnection(_connectionString);
    using var multi = await connection.QueryMultipleAsync(
        new CommandDefinition(
            sql,
            parameters,
            cancellationToken: cancellationToken));

    var totalCount = await multi.ReadSingleAsync<int>();
    var items = (await multi.ReadAsync<OrderSummaryDto>()).ToList();

    return new PagedResult<OrderSummaryDto>(
        items,
        totalCount,
        page,
        pageSize);
}
    public async Task<OrderDetailDto?> GetOrderByIdAsync(
        Guid orderId,
        Guid requesterUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, UserId, Status, PaymentStatus, PaymentReference,
            TotalAmount, CreatedAtUtc
            FROM Orders
            WHERE Id = @OrderId
              AND (@IsAdmin = 1 OR UserId = @RequesterUserId);

            SELECT ProductId, ProductName, UnitPrice, Quantity,
                   CAST(UnitPrice * Quantity AS DECIMAL(18, 2)) AS LineTotal
            FROM OrderItems
            WHERE OrderId = @OrderId;
            """;

        await using var connection = new SqlConnection(_connectionString);
        using var multi = await connection.QueryMultipleAsync(
            new CommandDefinition(
                sql,
                new { OrderId = orderId, RequesterUserId = requesterUserId, IsAdmin = isAdmin ? 1 : 0 },
                cancellationToken: cancellationToken));

        var orderRow = await multi.ReadSingleOrDefaultAsync<OrderRow>();
        if (orderRow is null)
            return null;

        var items = (await multi.ReadAsync<OrderItemDto>()).ToList();

        return new OrderDetailDto(
            orderRow.Id,
            orderRow.UserId,
            orderRow.Status,
            orderRow.PaymentStatus,
            orderRow.PaymentReference,
            orderRow.TotalAmount,
            orderRow.CreatedAtUtc,
            items);
    }

    public async Task<SalesSummaryDto> GetSalesSummaryAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                COUNT(*) AS TotalOrders,
                COALESCE(SUM(CASE WHEN Status IN ('Confirmed', 'Preparing', 'Shipped', 'Delivered') THEN 1 ELSE 0 END), 0) AS ConfirmedOrders,
                CAST(COALESCE(SUM(CASE WHEN Status IN ('Confirmed', 'Preparing', 'Shipped', 'Delivered') THEN TotalAmount ELSE 0 END), 0) AS DECIMAL(18, 2)) AS TotalRevenue,
                CAST(COALESCE(AVG(CASE WHEN Status IN ('Confirmed', 'Preparing', 'Shipped', 'Delivered') THEN TotalAmount END), 0) AS DECIMAL(18, 2)) AS AverageOrderValue
            FROM Orders;
            """;

        await using var connection = new SqlConnection(_connectionString);
        return await connection.QuerySingleAsync<SalesSummaryDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
    }

  private sealed record OrderRow(
    Guid Id,
    Guid UserId,
    string Status,
    string PaymentStatus,
    string? PaymentReference,
    decimal TotalAmount,
    DateTime CreatedAtUtc);
}