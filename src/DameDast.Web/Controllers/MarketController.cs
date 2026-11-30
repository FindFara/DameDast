using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using DameDast.Application.Features.Market.Models;
using DameDast.Application.Features.Market.Queries;
using DameDast.Application.Features.Market;
using Microsoft.AspNetCore.RateLimiting;

namespace DameDast.Web.Controllers;

[ApiController]
[Route("api/market")]
public sealed class MarketController(ISender sender) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public Task<MarketSnapshot> Read(CancellationToken cancellationToken) => sender.Send(new GetMarketQuery(), cancellationToken);
    [HttpGet("history")]
    [AllowAnonymous]
    public Task<IReadOnlyList<PricePoint>> History([FromQuery, BindRequired] string symbol, [FromQuery, BindRequired] int days, CancellationToken cancellationToken) =>
        sender.Send(new GetMarketHistoryQuery(symbol, days), cancellationToken);

    [HttpPost("requests")]
    [Authorize]
    [EnableRateLimiting("market-requests")]
    public Task<SymbolRequestReceipt> RequestSymbol(SymbolRequestInput input, CancellationToken cancellationToken) =>
        sender.Send(new RequestMarketSymbolCommand(input), cancellationToken);
}
