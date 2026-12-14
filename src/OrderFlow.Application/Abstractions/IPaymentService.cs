namespace OrderFlow.Application.Abstractions;

public sealed record PaymentResult(
    bool Succeeded,
    string? ProviderReference,
    string? FailureReason);

public interface IPaymentService
{
    Task<PaymentResult> ProcessAsync(
        decimal amount,
        string simulationToken,
        CancellationToken cancellationToken = default);
}