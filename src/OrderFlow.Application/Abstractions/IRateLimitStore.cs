namespace OrderFlow.Application.Abstractions;

public interface IRateLimitStore
{
    Task<long> IncrementAsync(string key, TimeSpan window);
}