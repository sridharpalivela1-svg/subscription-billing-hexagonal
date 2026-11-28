# Context

The legacy subscription renewal implementation lived in a single tightly coupled "God class" that combined HTTP/business orchestration, direct PostgreSQL pool creation and SQL queries, third-party payment gateway HTTP calls, and direct system clock access (`new Date()`, `Date.now()`).

This structure caused several severe engineering problems:
- **Untestable Business Rules**: Verifying the December 10% discount, expiration checks, or +1-year renewal math required a live database, network access, and manipulating the operating system clock.
- **High Blast Radius & Fragility**: Changes to SQL schemas, connection pooling, or payment vendor SDKs risked breaking core pricing and eligibility rules because infrastructure and domain concerns lived in the same methods.
- **Zero Portability**: The domain logic could not be reused across CLI jobs, message queues, or alternative storage/payment backends without duplicating rules.

# Decision

We refactored the billing module using **Hexagonal Architecture (Ports and Adapters)** combined with **Constructor Dependency Injection**:

1. **Domain Layer (`src/domain/`)**:
   - Defines pure domain entities (`User`, `Subscription`) and abstract output ports (`ISubscriptionRepository`, `IPaymentGateway`, `ITimeProvider`) under `src/domain/ports/`.
   - Implements `SubscriptionBillingService` in `src/domain/services/`, receiving its three port dependencies exclusively via constructor injection.
   - Contains zero imports from infrastructure libraries (`pg`, `express`, `dotenv`, HTTP clients) and zero direct calls to `new Date()` or `Date.now()`.

2. **Infrastructure Layer (`src/infrastructure/`)**:
   - Concrete adapters under `src/infrastructure/adapters/` implement the domain ports:
     - `SubscriptionRepository` (PostgreSQL via `pg` `Pool`)
     - `MockPaymentGateway` (simulated third-party payment provider)
     - `SystemTimeProvider` (wraps native JavaScript `Date` and UTC calendar arithmetic)
   - An Express HTTP adapter (`src/infrastructure/http/`) exposes `POST /api/renew` and wires the concrete adapters into `SubscriptionBillingService` at the composition root (`src/index.ts`).

# Consequences

## Benefits
- **100% Deterministic Unit Testing**: `SubscriptionBillingService` can be tested in milliseconds using in-memory test doubles, covering edge cases like December discounts, unexpired subscriptions, and payment gateway failures with zero network or disk I/O.
- **Strict Separation of Concerns**: Database drivers, HTTP frameworks, and third-party payment APIs can be upgraded or swapped without touching a single line of domain code.
- **Explicit Dependency Boundaries**: Constructor signatures clearly declare every external capability the billing service requires.

## Trade-offs
- **Increased File Count & Boilerplate**: Separating ports, entities, services, adapters, and composition wiring introduces more files and small interface abstractions compared to a single monolithic script.
- **Mapping Overhead**: Infrastructure adapters must translate between database rows/HTTP payloads and clean domain models.
- **Composition Root Responsibility**: Wiring concrete adapters into services must be maintained cleanly at application startup (`src/index.ts`).

# Code Smells Addressed

| Legacy Code Smell | Problem in Original Code | Hexagonal Solution |
| --- | --- | --- |
| **God Class** | Single class handled SQL, HTTP payments, clock reading, validation, and pricing rules. | Split responsibilities into `SubscriptionBillingService` (domain rules), `SubscriptionRepository` (persistence), `MockPaymentGateway` (payments), `SystemTimeProvider` (time), and Express routes (HTTP transport). |
| **Temporal Coupling (Hidden Clock Dependency)** | Inline `new Date()` and `Date.now()` calls made December discount and expiry boundary tests non-deterministic. | Extracted `ITimeProvider` (`now()`, `addYears()`) injected into `SubscriptionBillingService`, backed by `SystemTimeProvider` in production and fixed fake dates in unit tests. |
| **I/O Interleaving** | Direct `pg.Pool` queries and HTTP payment requests interleaved with conditional pricing and state transitions. | Isolated all I/O behind `ISubscriptionRepository` and `IPaymentGateway` interfaces, keeping domain logic pure and side-effect-free. |
| **Dependency Inversion Violation** | High-level billing rules depended directly on concrete database and HTTP client implementations. | Inverted dependencies so both domain rules and infrastructure adapters depend on domain-owned port abstractions. |
| **Hardcoded Infrastructure Configuration** | Connection strings and API keys coupled inside business methods. | Externalized configuration to environment variables documented in `.env.example` and injected at the composition root. |
