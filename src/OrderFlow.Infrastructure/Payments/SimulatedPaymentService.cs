using OrderFlow.Application.Abstractions;

namespace OrderFlow.Infrastructure.Payments;

public sealed class SimulatedPaymentService : IPaymentService
{
    public Task<PaymentResult> ProcessAsync(
        decimal amount,
        string simulationToken,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (amount <= 0)
        {
            return Task.FromResult(
                new PaymentResult(
                    false,
                    null,
                    "Ödeme tutarı sıfırdan büyük olmalıdır."));
        }

        var token = simulationToken.Trim();

        if (string.Equals(
                token,
                "sim-approved",
                StringComparison.OrdinalIgnoreCase))
        {
            var reference = $"SIM-{Guid.NewGuid():N}";

            return Task.FromResult(
                new PaymentResult(
                    true,
                    reference,
                    null));
        }

        if (string.Equals(
                token,
                "sim-declined",
                StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(
                new PaymentResult(
                    false,
                    null,
                    "Simüle ödeme sağlayıcısı ödemeyi reddetti."));
        }

        return Task.FromResult(
            new PaymentResult(
                false,
                null,
                "Geçersiz simülasyon token’ı."));
    }
}