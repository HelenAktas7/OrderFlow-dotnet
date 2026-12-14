# OrderFlow

OrderFlow is a .NET 10 backend for an electronics e-commerce application. It demonstrates secure API design, reliable order processing, database transactions, and event-driven messaging.

## Features

- JWT authentication and role-based authorization
- Paginated product catalog and product detail endpoints
- Customer-specific order access
- Idempotent order creation using the `Idempotency-Key` header
- Stock reservation with transaction and concurrency controls
- Simulated payment approval and decline flows
- Transactional Outbox publishing order events to RabbitMQ
- Redis caching for product details with cache invalidation
- EF Core for writes and migrations; Dapper for reporting queries
- Structured logging with Serilog
- OpenAPI/Swagger documentation
- Unit and SQL Server integration tests
- GitHub Actions CI for build and test

## Architecture

The solution follows Clean Architecture and separates responsibilities into:

- **Domain** — business entities, rules, and domain exceptions
- **Application** — use cases, commands, queries, and validation
- **Infrastructure** — EF Core, Dapper, Redis, and RabbitMQ implementations
- **API** — HTTP endpoints, authentication, middleware, and Swagger

## Technology Stack

- C# and .NET 10
- ASP.NET Core Web API
- SQL Server, Entity Framework Core, and Dapper
- Redis
- RabbitMQ
- JWT Bearer authentication
- Serilog
- xUnit
- Docker and GitHub Actions

## Run Locally

### Prerequisites

- .NET 10 SDK
- Docker Desktop
- Git

### Start the supporting services

```powershell
docker compose up -d