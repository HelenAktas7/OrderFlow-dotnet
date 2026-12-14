/*Domain entity'lerini (User içindeki PasswordHash dahil!) asla 
doğrudan API'den dışarı sızdırmayız. Dışarıya sadece istemcinin görmesi
 gereken veri paketlerini (DTO — Data Transfer Object) record
(değişmez/immutable tip) olarak döneriz*/
namespace OrderFlow.Application.DTOs;

public sealed record OrderItemRequest(Guid ProductId, int Quantity);

public sealed record OrderItemDto(
    Guid ProductId,
    string ProductName,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal);

public sealed record OrderDetailDto(
    Guid Id,
    Guid UserId,
    string Status,
    string PaymentStatus,
    string? PaymentReference,
    decimal TotalAmount,
    DateTime CreatedAtUtc,
    IReadOnlyCollection<OrderItemDto> Items);

public sealed record OrderSummaryDto(
    Guid Id,
    string Status,
    decimal TotalAmount,
    DateTime CreatedAtUtc);

public sealed record SalesSummaryDto(
    int TotalOrders,
    int ConfirmedOrders,
    decimal TotalRevenue,
    decimal AverageOrderValue);