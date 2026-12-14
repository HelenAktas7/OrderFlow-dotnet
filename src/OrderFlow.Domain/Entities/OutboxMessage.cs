/*OutboxMessage: Sipariş veritabanına kaydedilirken aynı transaction içinde bu tabloya mesaj yazılır. 
Böylece RabbitMQ o an kapalı olsa bile sipariş event'i kaybolmaz!*/
using OrderFlow.Domain.Common;

namespace OrderFlow.Domain.Entities;

public sealed class OutboxMessage : BaseEntity
{
    public string EventType { get; private set; } = string.Empty;
    public string PayloadJson { get; private set; } = string.Empty;
    public DateTime OccurredOnUtc { get; private set; }
    public DateTime? ProcessedOnUtc { get; private set; }
    public string? Error { get; private set; }

    private OutboxMessage() { }

    public OutboxMessage(string eventType, string payloadJson)
    {
        EventType = eventType;
        PayloadJson = payloadJson;
        OccurredOnUtc = DateTime.UtcNow;
    }

    public void MarkProcessed()
    {
        ProcessedOnUtc = DateTime.UtcNow;
        Error = null;
        Touch();
    }

    public void MarkFailed(string error)
    {
        Error = error;
        Touch();
    }
}