using OrderFlow.Application.Abstractions;
using StackExchange.Redis;

namespace OrderFlow.Infrastructure.Caching;

public sealed class RedisRateLimitStore : IRateLimitStore
{
    private const string IncrementScript = """
        local count = redis.call('INCR', KEYS[1])
        if count == 1 then
            redis.call('EXPIRE', KEYS[1], ARGV[1])
        end
        return count
        """;

    private readonly IDatabase _database;

    public RedisRateLimitStore(IConnectionMultiplexer redis)
    {
        _database = redis.GetDatabase();
    }

    public async Task<long> IncrementAsync(string key, TimeSpan window)
    {
        if (window <= TimeSpan.Zero)
        {
            throw new ArgumentOutOfRangeException(
                nameof(window),
                "Rate limit süresi sıfırdan büyük olmalıdır.");
        }

        var expirySeconds = (long)Math.Ceiling(window.TotalSeconds);

        var result = await _database.ScriptEvaluateAsync(
            IncrementScript,
            [new RedisKey(key)],
            [new RedisValue(expirySeconds.ToString(
    System.Globalization.CultureInfo.InvariantCulture))]);

        return (long)result;
    }
}