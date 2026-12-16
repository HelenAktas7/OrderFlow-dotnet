using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Application.Features.Orders;
using OrderFlow.Domain.Enums;

namespace OrderFlow.API.Controllers;

public sealed record CreateOrderRequest(
    string SimulationToken,
    IReadOnlyCollection<CreateOrderItemRequest>? Items);

public sealed record CreateOrderItemRequest(
    Guid ProductId,
    int Quantity);

public sealed record UpdateOrderStatusRequest(string Status);

[ApiController]
[Route("api/orders")]
[Authorize]
public sealed class OrdersController : ControllerBase
{
    private readonly ICommandHandler<CreateOrderCommand, OrderDetailDto>
        _createOrderHandler;

    private readonly ICommandHandler<UpdateOrderStatusCommand, OrderDetailDto>
        _updateOrderStatusHandler;

    private readonly IQueryHandler<GetOrderByIdQuery, OrderDetailDto>
        _getOrderByIdHandler;

    private readonly IQueryHandler<
        GetOrdersQuery,
        PagedResult<OrderSummaryDto>> _getOrdersHandler;

    public OrdersController(
        ICommandHandler<CreateOrderCommand, OrderDetailDto> createOrderHandler,
        ICommandHandler<UpdateOrderStatusCommand, OrderDetailDto> updateOrderStatusHandler,
        IQueryHandler<GetOrderByIdQuery, OrderDetailDto> getOrderByIdHandler,
        IQueryHandler<GetOrdersQuery, PagedResult<OrderSummaryDto>> getOrdersHandler)
    {
        _createOrderHandler = createOrderHandler;
        _updateOrderStatusHandler = updateOrderStatusHandler;
        _getOrderByIdHandler = getOrderByIdHandler;
        _getOrdersHandler = getOrdersHandler;
    }

    [HttpPost]
    [Authorize(Roles = nameof(UserRole.Customer))]
    public async Task<ActionResult<OrderDetailDto>> CreateOrder(
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
        [FromBody] CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var items = request.Items?
            .Select(item => new OrderItemRequest(item.ProductId, item.Quantity))
            .ToArray()
            ?? [];

        var result = await _createOrderHandler.HandleAsync(
            new CreateOrderCommand(
                userId,
                idempotencyKey ?? string.Empty,
                request.SimulationToken,
                items),
            cancellationToken);

        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<OrderSummaryDto>>> GetOrders(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var isAdmin = User.IsInRole(nameof(UserRole.Admin));

        var result = await _getOrdersHandler.HandleAsync(
            new GetOrdersQuery(userId, isAdmin, page, pageSize),
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("{orderId:guid}")]
    public async Task<ActionResult<OrderDetailDto>> GetOrderById(
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var isAdmin = User.IsInRole(nameof(UserRole.Admin));

        var result = await _getOrderByIdHandler.HandleAsync(
            new GetOrderByIdQuery(orderId, userId, isAdmin),
            cancellationToken);

        return Ok(result);
    }

    [HttpPut("{orderId:guid}/status")]
    [Authorize(Roles = nameof(UserRole.Admin))]
    public async Task<ActionResult<OrderDetailDto>> UpdateOrderStatus(
        Guid orderId,
        [FromBody] UpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        if (!Enum.TryParse<OrderStatus>(request.Status, ignoreCase: true, out var nextStatus))
        {
            return BadRequest(new { title = "Geçersiz sipariş durumu.", detail = "Desteklenen durumlar: Preparing, Shipped, Delivered, Cancelled." });
        }

        var result = await _updateOrderStatusHandler.HandleAsync(
            new UpdateOrderStatusCommand(orderId, nextStatus),
            cancellationToken);

        return Ok(result);
    }
}