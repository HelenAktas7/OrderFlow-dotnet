using FluentValidation;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Features.Products;

public sealed record CreateProductCommand(string Sku, string Name, decimal Price, int StockQuantity);

public sealed class CreateProductCommandValidator : AbstractValidator<CreateProductCommand>
{
    public CreateProductCommandValidator()
    {
        RuleFor(x => x.Sku).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Price).GreaterThan(0);
        RuleFor(x => x.StockQuantity).GreaterThanOrEqualTo(0);
    }
}

public sealed class CreateProductCommandHandler : ICommandHandler<CreateProductCommand, ProductDto>
{
    private readonly IProductRepository _products;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IValidator<CreateProductCommand> _validator;

    public CreateProductCommandHandler(
        IProductRepository products,
        IUnitOfWork unitOfWork,
        IValidator<CreateProductCommand> validator)
    {
        _products = products;
        _unitOfWork = unitOfWork;
        _validator = validator;
    }

    public async Task<ProductDto> HandleAsync(
        CreateProductCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
            throw new ValidationException(validation.Errors);

        var normalizedSku = command.Sku.Trim().ToUpperInvariant();
        var existing = await _products.GetBySkuAsync(normalizedSku, cancellationToken);
        if (existing is not null)
            throw new DomainException("SKU_ALREADY_EXISTS", $"'{normalizedSku}' SKU kodlu ürün zaten var.");

        var product = new Product(normalizedSku, command.Name, command.Price, command.StockQuantity);
        await _products.AddAsync(product, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new ProductDto(
            product.Id,
            product.Sku,
            product.Name,
            product.Price,
            product.StockQuantity,
            product.CreatedAtUtc);
    }
}

public sealed record UpdateProductCommand(Guid ProductId, decimal Price, int StockQuantity);

public sealed class UpdateProductCommandValidator : AbstractValidator<UpdateProductCommand>
{
    public UpdateProductCommandValidator()
    {
        RuleFor(x => x.ProductId).NotEmpty();
        RuleFor(x => x.Price).GreaterThan(0);
        RuleFor(x => x.StockQuantity).GreaterThanOrEqualTo(0);
    }
}

public sealed class UpdateProductCommandHandler : ICommandHandler<UpdateProductCommand, ProductDto>
{
    private readonly IProductRepository _products;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ICacheService _cache;
    private readonly IValidator<UpdateProductCommand> _validator;

    public UpdateProductCommandHandler(
        IProductRepository products,
        IUnitOfWork unitOfWork,
        ICacheService cache,
        IValidator<UpdateProductCommand> validator)
    {
        _products = products;
        _unitOfWork = unitOfWork;
        _cache = cache;
        _validator = validator;
    }

    public async Task<ProductDto> HandleAsync(
        UpdateProductCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
            throw new ValidationException(validation.Errors);

        var product = await _products.GetByIdAsync(command.ProductId, cancellationToken)
            ?? throw new DomainException("PRODUCT_NOT_FOUND", "Ürün bulunamadı.");

        product.UpdatePriceAndStock(command.Price, command.StockQuantity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        await _cache.RemoveAsync($"product:{product.Id}", cancellationToken);

        return new ProductDto(
            product.Id,
            product.Sku,
            product.Name,
            product.Price,
            product.StockQuantity,
            product.CreatedAtUtc);
    }
}

public sealed record GetProductsQuery(int Page = 1, int PageSize = 20, string? Search = null);

public sealed class GetProductsQueryHandler : IQueryHandler<GetProductsQuery, PagedResult<ProductDto>>
{
    private readonly IProductReadService _readService;

    public GetProductsQueryHandler(IProductReadService readService)
    {
        _readService = readService;
    }

    public Task<PagedResult<ProductDto>> HandleAsync(
        GetProductsQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        return _readService.GetProductsAsync(page, pageSize, query.Search, cancellationToken);
    }
}

public sealed record GetProductByIdQuery(Guid ProductId);

public sealed class GetProductByIdQueryHandler : IQueryHandler<GetProductByIdQuery, ProductDto>
{
    private readonly IProductReadService _readService;

    public GetProductByIdQueryHandler(IProductReadService readService)
    {
        _readService = readService;
    }

    public async Task<ProductDto> HandleAsync(
        GetProductByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        return await _readService.GetByIdAsync(query.ProductId, cancellationToken)
            ?? throw new DomainException("PRODUCT_NOT_FOUND", "Ürün bulunamadı.");
    }
}