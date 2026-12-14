namespace OrderFlow.Application.DTOs;

public sealed record ProductDto(
    Guid Id,
    string Sku,
    string Name,
    decimal Price,
    int StockQuantity,
    DateTime CreatedAtUtc);

public sealed record PagedResult<T>(
    IReadOnlyCollection<T> Items,
    int TotalCount,
    int Page,
    int PageSize);