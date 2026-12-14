using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Application.Features.Orders;
using OrderFlow.Domain.Enums;

namespace OrderFlow.API.Controllers;

[ApiController]
[Route("api/admin/reports")]
[Authorize(Roles = nameof(UserRole.Admin))]
public sealed class AdminReportsController : ControllerBase
{
    private readonly IQueryHandler<GetSalesSummaryQuery, SalesSummaryDto>
        _getSalesSummaryHandler;

    public AdminReportsController(
        IQueryHandler<GetSalesSummaryQuery, SalesSummaryDto>
            getSalesSummaryHandler)
    {
        _getSalesSummaryHandler = getSalesSummaryHandler;
    }

    [HttpGet("sales-summary")]
    public async Task<ActionResult<SalesSummaryDto>> GetSalesSummary(
        CancellationToken cancellationToken)
    {
        var result = await _getSalesSummaryHandler.HandleAsync(
            new GetSalesSummaryQuery(),
            cancellationToken);

        return Ok(result);
    }
}