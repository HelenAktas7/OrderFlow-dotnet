using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Application.Features.Products;
using OrderFlow.Domain.Enums;

namespace OrderFlow.API.Controllers;

public sealed record CreateProductRequest(
    string Sku,
    string Name,
    decimal Price,
    int StockQuantity);

public sealed record UpdateProductRequest(
    decimal Price,
    int StockQuantity);

[ApiController]
[Route("api/products")]
public sealed class ProductsController : ControllerBase
{
    private readonly IQueryHandler<
        GetProductsQuery,
        PagedResult<ProductDto>> _getProductsHandler;
    private readonly IQueryHandler<GetProductByIdQuery, ProductDto>
        _getProductByIdHandler;
    private readonly ICommandHandler<
        CreateProductCommand,
        ProductDto> _createProductHandler;
    private readonly ICommandHandler<UpdateProductCommand, ProductDto>
    _updateProductHandler;

    public ProductsController(
        IQueryHandler<GetProductsQuery, PagedResult<ProductDto>> getProductsHandler,
        IQueryHandler<GetProductByIdQuery, ProductDto> getProductByIdHandler,
        ICommandHandler<CreateProductCommand, ProductDto> createProductHandler,
        ICommandHandler<UpdateProductCommand, ProductDto> updateProductHandler)
    {
        _getProductsHandler = getProductsHandler;
        _getProductByIdHandler = getProductByIdHandler;
        _createProductHandler = createProductHandler;
        _updateProductHandler = updateProductHandler;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductDto>>> GetProducts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var query = new GetProductsQuery(page, pageSize, search);

        var result = await _getProductsHandler.HandleAsync(
            query,
            cancellationToken);

        return Ok(result);
    }
    [HttpGet("{productId:guid}")]
    public async Task<ActionResult<ProductDto>> GetProductById(
      Guid productId,
      CancellationToken cancellationToken)
    {
    var result = await _getProductByIdHandler.HandleAsync(
        new GetProductByIdQuery(productId),
        cancellationToken);

    return Ok(result);
    }
    [Authorize(Roles = nameof(UserRole.Admin))]
    [HttpPost]
    public async Task<ActionResult<ProductDto>> CreateProduct(
        [FromBody] CreateProductRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _createProductHandler.HandleAsync(
            new CreateProductCommand(
                request.Sku,
                request.Name,
                request.Price,
                request.StockQuantity),
            cancellationToken);

        return StatusCode(StatusCodes.Status201Created, result);
    }
    [Authorize(Roles = nameof(UserRole.Admin))]
[HttpPut("{productId:guid}")]
public async Task<ActionResult<ProductDto>> UpdateProduct(
    Guid productId,
    [FromBody] UpdateProductRequest request,
    CancellationToken cancellationToken)
{
    var result = await _updateProductHandler.HandleAsync(
        new UpdateProductCommand(
            productId,
            request.Price,
            request.StockQuantity),
        cancellationToken);

    return Ok(result);
}
}