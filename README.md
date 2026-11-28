# Subscription Billing Service (Hexagonal Architecture)

A refactored subscription billing API built with **Hexagonal Architecture (Ports and Adapters)** and **Dependency Injection**, decoupling core billing rules from PostgreSQL, third-party payment APIs, and the system clock.

## Architecture Overview

- **Domain Layer (`src/domain/`)**:
  - `entities/`: Pure domain models (`User`, `Subscription`).
  - `ports/`: Output port interfaces (`ISubscriptionRepository`, `IPaymentGateway`, `ITimeProvider`) with zero infrastructure imports.
  - `services/`: `SubscriptionBillingService` implementing renewal rules via constructor injection.
- **Infrastructure Layer (`src/infrastructure/`)**:
  - `adapters/`: `SubscriptionRepository` (PostgreSQL via `pg`), `MockPaymentGateway`, `SystemTimeProvider`.
  - `http/`: Express router exposing `POST /api/renew` and `GET /health`.
  - `config/`: Database pool configuration.
- **ADR**: Architecture Decision Record in `docs/ADR-001-Refactoring-God-Class.md`.

## Unit Tests

Run the isolated unit test suite with coverage (no database or network required):

```bash
npm install
npm test
```

## Running with Docker Compose

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
   (When running inside Docker Compose, ensure `DB_HOST=db`.)
2. Start PostgreSQL (with automatic schema creation and seeding via `db/init.sql`) and the API server on port `3000`:
   ```bash
   docker-compose up -d
   ```

## API Endpoint

- **POST `/api/renew`**
  - Request body: `{ "userId": "user-expired-001" }`
  - `200 OK`: `{ "success": true, "message": "Renewal successful" }`
  - `400 Bad Request`: `{ "success": false, "message": "Subscription is not yet expired" }`
