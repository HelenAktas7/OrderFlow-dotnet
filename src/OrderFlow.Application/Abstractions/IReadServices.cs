/*CQRS'in Query (Okuma) kanadı. Ağır EF Core entity takibi
(ChangeTracker) olmadan, doğrudan Dapper + saf SQL ile hızlı okuma yapacak servislerin sözleşmesidir.*/
using OrderFlow.Application.DTOs;

namespace OrderFlow.Application.Abstractions;

public interface IProductReadService
{
    Task<PagedResult<ProductDto>> GetProductsAsync(
        int page,
        int pageSize,
        string? search,
        CancellationToken cancellationToken = default);

    Task<ProductDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface IOrderReadService
{
    Task<PagedResult<OrderSummaryDto>> GetOrdersAsync(
    Guid requesterUserId,
    bool isAdmin,
    int page,
    int pageSize,
    CancellationToken cancellationToken = default);
    Task<OrderDetailDto?> GetOrderByIdAsync(
        Guid orderId,
        Guid requesterUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<SalesSummaryDto> GetSalesSummaryAsync(CancellationToken cancellationToken = default);
}