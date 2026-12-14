using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Abstractions;

namespace OrderFlow.API.Middleware;

public sealed class RedisRateLimitMiddleware
{
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    private readonly RequestDelegate _next;
    private readonly IRateLimitStore _rateLimitStore;
    private readonly ILogger<RedisRateLimitMiddleware> _logger;

    public RedisRateLimitMiddleware(
        RequestDelegate next,
        IRateLimitStore rateLimitStore,
        ILogger<RedisRateLimitMiddleware> logger)
    {
        _next = next;
        _rateLimitStore = rateLimitStore;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path.Value ?? string.Empty;

        // Swagger ve API dışındaki adresleri sayaca dahil etme.
        if (!path.StartsWith("/api/", StringComparison.OrdinalIgnoreCase))
        {
            await _next(context);
            return;
        }

        var isAuthenticationRequest =
            string.Equals(path, "/api/auth/login", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(path, "/api/auth/register", StringComparison.OrdinalIgnoreCase);

        var limit = isAuthenticationRequest ? 10 : 120;
        var policyName = isAuthenticationRequest ? "auth" : "api";

        // İstemci IP'sini sunucunun bağlantı bilgisinden alıyoruz.
        // X-Forwarded-For başlığını güvenilir proxy yapılandırması olmadan kullanma.
        var clientIp = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var key = $"orderflow:rate-limit:{policyName}:{clientIp}";

        var requestCount = await _rateLimitStore.IncrementAsync(key, Window);

        if (requestCount > limit)
        {
            _logger.LogWarning(
                "Rate limit aşıldı. Policy: {PolicyName}, ClientIp: {ClientIp}",
                policyName,
                clientIp);

            var problem = new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Çok fazla istek.",
                Detail = "İstek sınırına ulaşıldı. Bir süre bekleyip tekrar deneyin.",
                Instance = context.Request.Path
            };

            context.Response.Clear();
            context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
            context.Response.Headers["Retry-After"] = "60";
            context.Response.ContentType = "application/problem+json";

            await JsonSerializer.SerializeAsync(
                context.Response.Body,
                problem,
                cancellationToken: context.RequestAborted);

            return;
        }

        await _next(context);
    }
}