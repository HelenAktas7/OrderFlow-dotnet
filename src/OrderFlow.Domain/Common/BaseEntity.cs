namespace OrderFlow.Domain.Common;

public abstract class BaseEntity
{
    public Guid Id { get; protected set; } = Guid.NewGuid();
    public DateTime CreatedAtUtc { get; protected set; } = DateTime.UtcNow;
    public DateTime? UpdatedAtUtc { get; protected set; }

    protected void Touch()
    {
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
/*Tüm tabloların ortak alanlarını (Id, CreatedAtUtc, UpdatedAtUtc) tek yerde toplar (DRY prensibi). abstract olduğu için tek başına nesne üretilemez, sadece miras alınır.*/