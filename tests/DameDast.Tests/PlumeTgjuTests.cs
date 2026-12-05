using System.Collections.Concurrent;
using System.Net;
using System.Text.Json;
using DameDast.Application.Features.Market.Models;
using DameDast.Application.Interfaces.Market;
using DameDast.Infrastructure.Services.Market;
using Xunit;

namespace DameDast.Tests;

public sealed class PlumeTgjuTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 5, 21, 50, 0, TimeSpan.Zero);
    private const string Intraday = """{"data":[["0.00842676","01:17:22","<span class=\"high\">-</span>","0.08%"],["0.00841991","01:15:27","-","0.05%"]]}""";
    private static MarketInstrument Plume => MarketCatalog.Instruments.Single(i => i.Symbol == "PLUME");

    [Fact]
    public void PlumeUsesTgjuWithoutChangingItsDollarUnit()
    {
        Assert.Equal("tgju", Plume.Provider);
        Assert.Equal("crypto-plume", Plume.Key);
        Assert.Equal("USD / PLUME", Plume.Unit);
        Assert.Equal(1, Plume.Divisor);
        Assert.Equal("https://www.tgju.org/profile/crypto-plume", Plume.SourceUrl);
    }

    [Fact]
    public void IntradayQuoteKeepsPrecisionAndTehranTimeWithoutMislabelingTickChanges()
    {
        using var json = JsonDocument.Parse(Intraday);
        var quote = MarketService.ParseTgjuIntradayQuote(json.RootElement, Plume, Now)!;
        Assert.Equal(0.00842676m, quote.Price);
        Assert.Equal("USD / PLUME", quote.Unit);
        Assert.Equal("TGJU", quote.Source);
        Assert.Null(quote.ChangePercent);
        Assert.Equal(new DateTimeOffset(2026, 12, 6, 1, 17, 22, TimeSpan.FromHours(3.5)), quote.AsOf);
    }

    [Fact]
    public void MidnightQuoteRetainsThePreviousDayRatherThanBecomingAFuturePrice()
    {
        using var json = JsonDocument.Parse("""{"data":[["0.0084","23:59:10"]]}""");
        var now = new DateTimeOffset(2026, 12, 6, 0, 1, 0, TimeSpan.FromHours(3.5));
        var quote = MarketService.ParseTgjuIntradayQuote(json.RootElement, Plume, now)!;
        Assert.Equal(new DateTimeOffset(2026, 12, 5, 23, 59, 10, TimeSpan.FromHours(3.5)), quote.AsOf);
    }

    [Theory]
    [InlineData("{\"data\":[]}")]
    [InlineData("{\"data\":[[\"0\",\"01:17:22\"]]}")]
    [InlineData("{\"data\":[[\"NaN\",\"01:17:22\"]]}")]
    [InlineData("{\"data\":[[\"0.0084\",\"12:00:00\"]]}")]
    public void InvalidOrFuturePricesAreNotPublished(string source)
    {
        using var json = JsonDocument.Parse(source);
        Assert.Null(MarketService.ParseTgjuIntradayQuote(json.RootElement, Plume, Now));
    }

    [Fact]
    public async Task ServiceLoadsCachesAndArchivesPlumeUsingOnlyTgju()
    {
        using var handler = new Feeds();
        using var http = new HttpClient(handler);
        var samples = new Samples();
        var service = new MarketService(http, samples, new Clock());
        var result = await service.ReadAsync(default);
        Assert.Equal(0.00842676m, Assert.Single(result.Quotes).Price);
        Assert.Equal("PLUME", Assert.Single(samples.Stored).Symbol);
        await service.ReadAsync(default);
        Assert.Single(handler.Requests.Where(url => url.Contains("today-table-data/crypto-plume")));
        var history = await service.HistoryAsync("PLUME", 7, default);
        Assert.Equal(0.0083m, Assert.Single(history).Price);
        Assert.Contains(handler.Requests, url => url.Contains("summary-table-data/crypto-plume"));
        Assert.DoesNotContain(handler.Requests, url => url.Contains("coinbase", StringComparison.OrdinalIgnoreCase));
    }

    private sealed class Clock : TimeProvider { public override DateTimeOffset GetUtcNow() => Now; }
    private sealed class Samples : IMarketSampleRepository
    {
        public IReadOnlyList<MarketQuote> Stored { get; private set; } = [];
        public Task RecordAsync(IReadOnlyList<MarketQuote> quotes, CancellationToken token) { Stored = quotes.ToArray(); return Task.CompletedTask; }
        public Task<IReadOnlyList<PricePoint>> ReadAsync(string symbol, long since, CancellationToken token) => Task.FromResult<IReadOnlyList<PricePoint>>([]);
    }
    private sealed class Feeds : HttpMessageHandler
    {
        public ConcurrentBag<string> Requests { get; } = [];
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            var url = request.RequestUri!.ToString(); Requests.Add(url);
            string? json = url.Contains("today-table-data/crypto-plume") ? Intraday
                : url.Contains("summary-table-data/crypto-plume") ? """{"data":[["0.0092","0.0079","0.0094","0.0083","-","-","2026/12/05","1405/09/14"]]}"""
                : url.Contains("call1.tgju.org") ? "{\"current\":{}}" : null;
            return Task.FromResult(new HttpResponseMessage(json is null ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.OK) { Content = new StringContent(json ?? "{}") });
        }
    }
}
