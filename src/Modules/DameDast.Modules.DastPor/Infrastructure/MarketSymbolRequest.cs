namespace DameDast.Infrastructure;

public sealed class MarketSymbolRequest
{
    public Guid Id { get; set; }
    public required string UserId { get; set; }
    public required string Symbol { get; set; }
    public required string NormalizedSymbol { get; set; }
    public required string Category { get; set; }
    public required string Details { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
