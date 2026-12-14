namespace OrderFlow.Domain.Entities;
/*IdempotencyRecord: Aynı Idempotency-Key ile 2. kez gelen istekte işlemi 
tekrar yapmayıp ilk kaydedilen ResponseBodyJson'ı dönmemizi sağlar.*/
public sealed class IdempotencyRecord
{
    public string Key { get; private set; } = string.Empty;
    public Guid UserId { get; private set; }
    public string RequestHash { get; private set; } = string.Empty;
    public int ResponseStatusCode { get; private set; }
    public string ResponseBodyJson { get; private set; } = string.Empty;
    public DateTime CreatedAtUtc { get; private set; } = DateTime.UtcNow;

    private IdempotencyRecord() { }

    public IdempotencyRecord(
        string key,
        Guid userId,
        string requestHash,
        int responseStatusCode,
        string responseBodyJson)
    {
        Key = key;
        UserId = userId;
        RequestHash = requestHash;
        ResponseStatusCode = responseStatusCode;
        ResponseBodyJson = responseBodyJson;
    }
}