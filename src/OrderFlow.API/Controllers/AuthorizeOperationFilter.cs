using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace OrderFlow.API;

public sealed class AuthorizeOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var methodRequiresAuthorization = context.MethodInfo
            .GetCustomAttributes(inherit: true)
            .OfType<AuthorizeAttribute>()
            .Any();

        var controllerRequiresAuthorization = context.MethodInfo
            .DeclaringType?
            .GetCustomAttributes(inherit: true)
            .OfType<AuthorizeAttribute>()
            .Any() == true;

        var requiresAuthorization =
            methodRequiresAuthorization || controllerRequiresAuthorization;

        if (!requiresAuthorization)
        {
            return;
        }

        operation.Responses ??= new OpenApiResponses();

        operation.Responses.TryAdd(
            "401",
            new OpenApiResponse { Description = "Unauthorized" });

        operation.Responses.TryAdd(
            "403",
            new OpenApiResponse { Description = "Forbidden" });

        operation.Security =
        [
            new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", context.Document)] = []
            }
        ];
    }
}