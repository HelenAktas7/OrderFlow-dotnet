/* Her katmanın kendi servislerini DI (Dependency Injection) konteynerine kendisinin kaydetmesini sağlar; Program.cs tertemiz kalır */
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Application.Features.Auth;
using OrderFlow.Application.Features.Orders;
using OrderFlow.Application.Features.Products;
namespace OrderFlow.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        services.AddScoped<ICommandHandler<RegisterCommand, AuthResponse>, RegisterCommandHandler>();
        services.AddScoped<ICommandHandler<LoginCommand, AuthResponse>, LoginCommandHandler>();

        services.AddScoped<ICommandHandler<CreateProductCommand, ProductDto>, CreateProductCommandHandler>();
        services.AddScoped<ICommandHandler<UpdateProductCommand, ProductDto>, UpdateProductCommandHandler>();
        services.AddScoped<IQueryHandler<GetProductsQuery, PagedResult<ProductDto>>, GetProductsQueryHandler>();
        services.AddScoped<IQueryHandler<GetProductByIdQuery, ProductDto>, GetProductByIdQueryHandler>();

        services.AddScoped<ICommandHandler<CreateOrderCommand, OrderDetailDto>, CreateOrderCommandHandler>();
        services.AddScoped<ICommandHandler<UpdateOrderStatusCommand, OrderDetailDto>, UpdateOrderStatusCommandHandler>();
        services.AddScoped<IQueryHandler<GetOrderByIdQuery, OrderDetailDto>, GetOrderByIdQueryHandler>();
        services.AddScoped<IQueryHandler<GetOrdersQuery, PagedResult<OrderSummaryDto>>,GetOrdersQueryHandler>();
        services.AddScoped<IQueryHandler<GetSalesSummaryQuery, SalesSummaryDto>, GetSalesSummaryQueryHandler>();
        
        return services;
    }
}