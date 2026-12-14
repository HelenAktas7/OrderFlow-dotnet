namespace OrderFlow.Domain.Exceptions;

public class DomainException : Exception
{
    public string Code { get; }

    public DomainException(
    string code,
    string message,
    Exception? innerException = null)
    : base(message, innerException)
{
    Code = code;
}
}
/*İş kuralı bozulduğunda rastgele Exception fırlatmak yerine kodlu (Code) iş hatası fırlatırız.
 API katmanındaki Global Exception Middleware bunu yakalayıp kullanıcıya temiz HTTP 400/409 JSON cevabı dönecek.*/