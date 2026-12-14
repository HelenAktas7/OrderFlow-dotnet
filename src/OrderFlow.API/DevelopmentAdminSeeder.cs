using OrderFlow.Application.Abstractions;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;

namespace OrderFlow.API;

public static class DevelopmentAdminSeeder
{
    public static async Task SeedAsync(
        IServiceProvider services,
        IConfiguration configuration)
    {
        var email = configuration["BootstrapAdmin:Email"];
        var password = configuration["BootstrapAdmin:Password"];

        // Admin ayarları girilmemişse oluşturma adımını atla.
        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var fullName = configuration["BootstrapAdmin:FullName"]
            ?? "OrderFlow Local Admin";

        using var scope = services.CreateScope();

        var users = scope.ServiceProvider.GetRequiredService<IUserRepository>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();

        var normalizedEmail = email.Trim().ToLowerInvariant();
        var existingUser = await users.GetByEmailAsync(normalizedEmail);

        // Aynı e-posta varsa rolünü veya parolasını otomatik değiştirme.
        if (existingUser is not null)
        {
            return;
        }

        var admin = new User(
            normalizedEmail,
            fullName,
            passwordHasher.Hash(password),
            UserRole.Admin);

        await users.AddAsync(admin);
        await unitOfWork.SaveChangesAsync();
    }
}