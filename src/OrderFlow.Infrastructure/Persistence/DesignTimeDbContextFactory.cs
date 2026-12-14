using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace OrderFlow.Infrastructure.Persistence;

public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<OrderFlowDbContext>
{
    public OrderFlowDbContext CreateDbContext(string[] args)
    {
        var password = Environment.GetEnvironmentVariable("MSSQL_SA_PASSWORD");

        if (string.IsNullOrWhiteSpace(password))
        {
            var envFile = Path.Combine(Directory.GetCurrentDirectory(), ".env");
            if (File.Exists(envFile))
            {
                foreach (var line in File.ReadAllLines(envFile))
                {
                    if (line.StartsWith("MSSQL_SA_PASSWORD=", StringComparison.Ordinal))
                    {
                        password = line["MSSQL_SA_PASSWORD=".Length..].Trim();
                        break;
                    }
                }
            }
        }

        if (string.IsNullOrWhiteSpace(password))
            password = "OrderFlow@2026!";

        var connectionString =
            $"Server=localhost,1433;Database=OrderFlowDb;User Id=sa;Password={password};TrustServerCertificate=True;Encrypt=False;";

        var optionsBuilder = new DbContextOptionsBuilder<OrderFlowDbContext>();
        optionsBuilder.UseSqlServer(connectionString);

        return new OrderFlowDbContext(optionsBuilder.Options);
    }
}