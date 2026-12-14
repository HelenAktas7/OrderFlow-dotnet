using System.Text.Json;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.API.Middleware;

public sealed class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ValidationException exception)
        {
            var errors = exception.Errors
                .GroupBy(error => error.PropertyName)
                .ToDictionary(
                    group => group.Key,
                    group => group.Select(error => error.ErrorMessage).ToArray());

            var problem = new ValidationProblemDetails(errors)
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "İstek doğrulanamadı.",
                Instance = context.Request.Path
            };

            context.Response.Clear();
            context.Response.StatusCode = StatusCodes.Status400BadRequest;

            await WriteProblemAsync(context, problem);
        }
        catch (DomainException exception)
        {
            var (statusCode, title) = GetStatusCode(exception.Code);

            if (exception.InnerException is not null)
            {
                _logger.LogWarning(
                    exception,
                    "İş kuralı hatasının iç teknik ayrıntısı mevcut. " +
                    "Kod: {ErrorCode}, HTTP {StatusCode}",
                    exception.Code,
                    statusCode);
            }
            else
            {
                _logger.LogInformation(
                    "İş kuralı hatası {ErrorCode}; HTTP {StatusCode} döndürüldü.",
                    exception.Code,
                    statusCode);
            }

            var problem = new ProblemDetails
            {
                Status = statusCode,
                Title = title,
                Detail = exception.Message,
                Instance = context.Request.Path
            };

            context.Response.Clear();
            context.Response.StatusCode = statusCode;

            await WriteProblemAsync(context, problem);
        }
        catch (Exception exception)
        {
            _logger.LogError(
                exception,
                "İstek işlenirken beklenmeyen hata oluştu.");

            var problem = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Sunucu hatası.",
                Detail = "İstek işlenirken beklenmeyen bir hata oluştu.",
                Instance = context.Request.Path
            };

            context.Response.Clear();
            context.Response.StatusCode =
                StatusCodes.Status500InternalServerError;

            await WriteProblemAsync(context, problem);
        }
    }

    private static async Task WriteProblemAsync<TProblem>(
        HttpContext context,
        TProblem problem)
    {
        context.Response.ContentType = "application/problem+json";

        await JsonSerializer.SerializeAsync(
            context.Response.Body,
            problem,
            cancellationToken: context.RequestAborted);
    }

    private static (int StatusCode, string Title) GetStatusCode(string errorCode)
    {
        return errorCode switch
        {
            "INVALID_CREDENTIALS" =>
                (StatusCodes.Status401Unauthorized, "Giriş başarısız."),

            "PRODUCT_NOT_FOUND" or "ORDER_NOT_FOUND" =>
                (StatusCodes.Status404NotFound, "Kayıt bulunamadı."),

            "EMAIL_ALREADY_EXISTS" or "SKU_ALREADY_EXISTS" or
            "INSUFFICIENT_STOCK" or "CONCURRENCY_CONFLICT" or
            "IDEMPOTENCY_KEY_REUSED" =>
                (StatusCodes.Status409Conflict, "İstek mevcut verilerle çakışıyor."),

            _ =>
                (StatusCodes.Status400BadRequest, "İstek işlenemedi.")
        };
    }
}