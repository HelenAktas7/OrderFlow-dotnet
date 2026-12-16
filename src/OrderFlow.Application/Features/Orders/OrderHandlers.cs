using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FluentValidation;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;
using System.Linq;
namespace OrderFlow.Application.Features.Orders;

public sealed record CreateOrderCommand(
    Guid UserId,
    string IdempotencyKey,
    string SimulationToken,
    IReadOnlyCollection<OrderItemRequest> Items);

public sealed class CreateOrderCommandValidator : AbstractValidator<CreateOrderCommand>
{
    public CreateOrderCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.IdempotencyKey)
            .NotEmpty()
            .MaximumLength(100);
        RuleFor(x => x.SimulationToken)
            .NotEmpty();

        RuleFor(x => x.Items)
            .NotEmpty()
            .WithMessage("Sipariş en az bir ürün içermelidir.");

        RuleFor(x => x.Items)
            .Must(items => items.Select(i => i.ProductId).Distinct().Count() == items.Count)
            .WithMessage("Aynı ürün bir siparişte birden fazla satırda gönderilemez.");

        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.ProductId).NotEmpty();
            item.RuleFor(i => i.Quantity)
                .GreaterThan(0)
                .LessThanOrEqualTo(1000);
        });
    }
}

public sealed class CreateOrderCommandHandler : ICommandHandler<CreateOrderCommand, OrderDetailDto>
{
    private readonly IProductRepository _products;
    private readonly IOrderRepository _orders;
    private readonly IIdempotencyRepository _idempotency;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ICacheService _cache;
    private readonly IValidator<CreateOrderCommand> _validator;
    private readonly IPaymentService _paymentService;

    public CreateOrderCommandHandler(
        IProductRepository products,
        IOrderRepository orders,
        IIdempotencyRepository idempotency,
        IUnitOfWork unitOfWork,
        ICacheService cache,
        IPaymentService paymentService,
        IValidator<CreateOrderCommand> validator)
    {
        _products = products;
        _orders = orders;
        _idempotency = idempotency;
        _unitOfWork = unitOfWork;
        _cache = cache;
        _paymentService=paymentService;
        _validator = validator;
    }

    public async Task<OrderDetailDto> HandleAsync(
        CreateOrderCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
            throw new ValidationException(validation.Errors);
        await using var transaction =
    await _unitOfWork.BeginTransactionAsync(cancellationToken);
        var requestHash = ComputeRequestHash(
    command.Items,
    command.SimulationToken);
        var existingRecord = await _idempotency.GetAsync(
            command.IdempotencyKey.Trim(),
            command.UserId,
            cancellationToken);

        if (existingRecord is not null)
        {
            if (existingRecord.RequestHash != requestHash)
                throw new DomainException(
                    "IDEMPOTENCY_KEY_REUSED",
                    "Bu Idempotency-Key daha önce farklı bir sipariş içeriğiyle kullanıldı.");

            var existingResponse =
    JsonSerializer.Deserialize<OrderDetailDto>(existingRecord.ResponseBodyJson)
    ?? throw new DomainException(
        "IDEMPOTENCY_READ_ERROR",
        "Kayıtlı yanıt okunamadı.");

await transaction.CommitAsync(cancellationToken);
return existingResponse;
        }

        var order = new Order(command.UserId, command.IdempotencyKey);
        var affectedProductIds = new List<Guid>(command.Items.Count);

        foreach (var item in command.Items)
        {
            var product = await _products.GetByIdAsync(item.ProductId, cancellationToken)
                ?? throw new DomainException("PRODUCT_NOT_FOUND", $"Ürün bulunamadı: {item.ProductId}");

            product.ReserveStock(item.Quantity);
            order.AddItem(product, item.Quantity);
            affectedProductIds.Add(product.Id);
        }

       var paymentResult = await _paymentService.ProcessAsync(
    order.TotalAmount,
    command.SimulationToken,
    cancellationToken);

if (paymentResult.Succeeded)
{
    order.MarkPaymentSucceeded(paymentResult.ProviderReference!);
    order.Confirm();
}
else
{
    foreach (var item in command.Items)
    {
        var product = await _products.GetByIdAsync(
            item.ProductId,
            cancellationToken);

        product!.ReleaseStock(item.Quantity);
    }

    order.MarkPaymentFailed(
        paymentResult.FailureReason ?? "Ödeme başarısız oldu.");
}

        var responseDto = new OrderDetailDto(
            order.Id,
            order.UserId,
            order.Status.ToString(),
            order.PaymentStatus.ToString(),
            order.PaymentReference,
            order.TotalAmount,
            order.CreatedAtUtc,
            order.Items.Select(i => new OrderItemDto(
                i.ProductId,
                i.ProductName,
                i.UnitPrice,
                i.Quantity,
                i.LineTotal)).ToList());

        var outboxPayload = JsonSerializer.Serialize(new
        {
            OrderId = order.Id,
            order.UserId,
            order.TotalAmount,
            ItemCount = order.Items.Count,
            ConfirmedAtUtc = DateTime.UtcNow
        });

        await _orders.AddAsync(order, cancellationToken);
        if (paymentResult.Succeeded)
{
    await _orders.AddOutboxMessageAsync(
        new OutboxMessage("OrderConfirmed", outboxPayload),
        cancellationToken);
}
        var idempotencyRecord = new IdempotencyRecord(
            order.IdempotencyKey,
            command.UserId,
            requestHash,
            201,
            JsonSerializer.Serialize(responseDto));

        await _idempotency.AddAsync(idempotencyRecord, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        foreach (var productId in affectedProductIds)
        {
            await _cache.RemoveAsync($"product:{productId}", cancellationToken);
        }

        return responseDto;
    }

private static string ComputeRequestHash(
    IReadOnlyCollection<OrderItemRequest> items,
    string simulationToken)
{
    var canonicalItems = items
        .OrderBy(item => item.ProductId)
        .Select(item => $"{item.ProductId}:{item.Quantity}");

    var canonicalRequest =
        $"{simulationToken.Trim().ToLowerInvariant()}|{string.Join("|", canonicalItems)}";

    var bytes = Encoding.UTF8.GetBytes(canonicalRequest);
    return Convert.ToHexString(SHA256.HashData(bytes));
}
}
public sealed record GetOrdersQuery(
    Guid RequesterUserId,
    bool IsAdmin,
    int Page = 1,
    int PageSize = 20);

public sealed class GetOrdersQueryHandler
    : IQueryHandler<GetOrdersQuery, PagedResult<OrderSummaryDto>>
{
    private readonly IOrderReadService _readService;

    public GetOrdersQueryHandler(IOrderReadService readService)
    {
        _readService = readService;
    }

    public Task<PagedResult<OrderSummaryDto>> HandleAsync(
        GetOrdersQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        return _readService.GetOrdersAsync(
            query.RequesterUserId,
            query.IsAdmin,
            page,
            pageSize,
            cancellationToken);
    }
}
public sealed record GetOrderByIdQuery(Guid OrderId, Guid RequesterUserId, bool IsAdmin);

public sealed class GetOrderByIdQueryHandler : IQueryHandler<GetOrderByIdQuery, OrderDetailDto>
{
    private readonly IOrderReadService _readService;

    public GetOrderByIdQueryHandler(IOrderReadService readService)
    {
        _readService = readService;
    }

    public async Task<OrderDetailDto> HandleAsync(
        GetOrderByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        return await _readService.GetOrderByIdAsync(
                query.OrderId,
                query.RequesterUserId,
                query.IsAdmin,
                cancellationToken)
            ?? throw new DomainException("ORDER_NOT_FOUND", "Sipariş bulunamadı.");
    }
}

public sealed record GetSalesSummaryQuery;

public sealed class GetSalesSummaryQueryHandler : IQueryHandler<GetSalesSummaryQuery, SalesSummaryDto>
{
    private readonly IOrderReadService _readService;

    public GetSalesSummaryQueryHandler(IOrderReadService readService)
    {
        _readService = readService;
    }

    public Task<SalesSummaryDto> HandleAsync(
        GetSalesSummaryQuery query,
        CancellationToken cancellationToken = default)
    {
        return _readService.GetSalesSummaryAsync(cancellationToken);
    }
}

public sealed record UpdateOrderStatusCommand(Guid OrderId, OrderStatus Status);

public sealed class UpdateOrderStatusCommandHandler
    : ICommandHandler<UpdateOrderStatusCommand, OrderDetailDto>
{
    private readonly IOrderRepository _orders;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateOrderStatusCommandHandler(
        IOrderRepository orders,
        IUnitOfWork unitOfWork)
    {
        _orders = orders;
        _unitOfWork = unitOfWork;
    }

    public async Task<OrderDetailDto> HandleAsync(
        UpdateOrderStatusCommand command,
        CancellationToken cancellationToken = default)
    {
        var order = await _orders.GetByIdWithItemsAsync(command.OrderId, cancellationToken)
            ?? throw new DomainException("ORDER_NOT_FOUND", "Sipariş bulunamadı.");

        order.UpdateFulfillmentStatus(command.Status);

        var outboxPayload = JsonSerializer.Serialize(new
        {
            OrderId = order.Id,
            order.UserId,
            NewStatus = order.Status.ToString(),
            ChangedAtUtc = DateTime.UtcNow
        });

        await _orders.AddOutboxMessageAsync(
            new OutboxMessage("OrderStatusChanged", outboxPayload),
            cancellationToken);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new OrderDetailDto(
            order.Id,
            order.UserId,
            order.Status.ToString(),
            order.PaymentStatus.ToString(),
            order.PaymentReference,
            order.TotalAmount,
            order.CreatedAtUtc,
            order.Items.Select(i => new OrderItemDto(
                i.ProductId,
                i.ProductName,
                i.UnitPrice,
                i.Quantity,
                i.LineTotal)).ToList());
    }
}
