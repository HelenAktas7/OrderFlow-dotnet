# OrderFlow

OrderFlow is a full-stack electronics e-commerce platform built with **.NET 10 (Clean Architecture)** and **React + TypeScript (Vite)**. It demonstrates secure API design, reliable order processing, database transactions, concurrency control, event-driven messaging, and a modern multi-page storefront.

## Highlights

### Backend (.NET 10)
- **Authentication & RBAC:** JWT Bearer authentication with `Customer` and `Admin` roles
- **Catalog & Search:** Paginated product listing and cached product detail endpoints
- **Reliable Order Processing:**
  - Idempotent order creation via `Idempotency-Key` header + SHA-256 request payload hashing
  - Transactional stock reservation with optimistic concurrency (`RowVersion`)
  - Simulated payment approval (`sim-approved`) and decline (`sim-declined`) with automatic stock release
  - Order fulfillment state machine (`Confirmed → Preparing → Shipped → Delivered`)
- **Event-Driven Architecture:** Transactional Outbox pattern publishing order events to RabbitMQ with background publisher & consumer workers
- **Caching & Performance:** Redis caching with cache invalidation on writes, Redis-backed rate limiting, EF Core for writes, Dapper for read/reporting queries
- **Observability & Quality:** Serilog structured logging, global RFC 7807 `ProblemDetails` exception middleware, xUnit unit tests + Testcontainers SQL Server integration tests, GitHub Actions CI

### Frontend (React 19 + TypeScript + Vite)
- **Storefront & Discovery:** Top category navigation, Best Sellers & Discounts views, collapsible sidebar filters (subcategory, brand, price range, stock/discount toggles), sorting, and pagination
- **Full-Page Shopping Flow:** Product detail pages, persistent Cart & Checkout page with `Idempotency-Key` retry protection, Favorites page, and full-page Orders with a live 4-step shipment tracker
- **Admin Dashboard:** Dapper sales summary KPIs, product creation, price/stock updates (triggering Redis cache invalidation), and live shipment status management

## Architecture

```text
src/
├── OrderFlow.Domain          # Entities, domain rules, state machine, domain exceptions
├── OrderFlow.Application     # CQRS handlers, DTOs, FluentValidation validators, abstractions
├── OrderFlow.Infrastructure  # EF Core, Dapper read services, Redis, RabbitMQ Outbox workers
└── OrderFlow.API             # REST controllers, JWT auth, CORS, rate limit & exception middleware
frontend/
└── src/                      # React + TypeScript pages, components, contexts, central API client
tests/
├── OrderFlow.UnitTests       # xUnit + FluentAssertions domain & handler tests
└── OrderFlow.IntegrationTests # Testcontainers SQL Server transactional persistence tests
```

## Run Locally

### Prerequisites
- .NET 10 SDK
- Node.js 22+
- Docker Desktop

### 1. Start Infrastructure (SQL Server, Redis, RabbitMQ)
```powershell
docker compose up -d
```

### 2. Run Backend API (`http://localhost:5065`)
```powershell
dotnet run --project src/OrderFlow.API
```
- Swagger UI: `http://localhost:5065/swagger`
- RabbitMQ Management: `http://localhost:15672`

### 3. Run Frontend (`http://localhost:5173`)
```powershell
cd frontend
cp .env.example .env
npm ci
npm run dev
```

### 4. Run Tests
```powershell
dotnet test ./Orderflow.slnx
```