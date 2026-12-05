# Backend Engineering Lab

A modular e-commerce backend built with **Node.js, TypeScript, Express, PostgreSQL, Prisma, Redis, and BullMQ**.

The application provides a structured foundation for e-commerce operations, including user management, authentication, authorization, product and category management, shopping carts, order processing, payment strategy abstractions, caching, and asynchronous background processing.

It also includes production-oriented infrastructure for containerization, structured logging, metrics collection, centralized log aggregation, and alerting.

---

## Features

### Core Application
- User registration and management
- JWT-based authentication
- Role-based access control (RBAC)
- Product and category management
- Shopping cart management
- Order creation and lifecycle management
- Transactional checkout
- Inventory validation and stock management
- Payment strategy abstraction
- Request validation with Zod
- OpenAPI / Swagger documentation

### Infrastructure and Performance
- PostgreSQL as the primary relational database
- Prisma ORM
- Redis caching
- Cache invalidation strategies
- Redis-based rate limiting patterns
- Distributed locking primitives
- Background job processing with BullMQ
- Delayed and recurring jobs
- Retry and exponential backoff
- Job monitoring and manual retry
- Idempotency protection for background jobs

### Production and Observability
- Multi-stage Docker build
- Docker Compose service orchestration
- Production environment configuration
- Structured logging with Pino
- Metrics collection with Prometheus
- Dashboards and alerting with Grafana
- Centralized log aggregation with Loki
- Container log collection with Grafana Alloy
- Telegram alert notifications
- Container health checks
- Graceful application shutdown

---

## Technology Stack

| Category | Technologies |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Web Framework | Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Validation | Zod |
| Authentication | JWT, Argon2 |
| Cache and Data Store | Redis |
| Background Jobs | BullMQ |
| Redis Client | node-redis, ioredis |
| Testing | Vitest |
| Logging | Pino |
| Metrics | Prometheus |
| Monitoring and Dashboards | Grafana |
| Log Aggregation | Loki |
| Log Collection | Grafana Alloy |
| Containerization | Docker, Docker Compose |
| API Documentation | Swagger / OpenAPI |

---

## Architecture

The application follows a **Clean Architecture-inspired layered architecture** implemented as a modular monolith.

The architecture separates business logic, application workflows, infrastructure implementations, and HTTP delivery.

```text
src/
├── domain/
│   └── ...
├── application/
│   ├── jobs/
│   └── ...
├── infrastructure/
│   ├── cache/
│   ├── database/
│   ├── logging/
│   ├── monitoring/
│   ├── queue/
│   └── ...
├── presentation/
│   ├── controllers/
│   ├── middleware/
│   └── routes/
├── workers/
├── generated/
└── ...
```

### Domain Layer
Contains domain entities, business rules, repository contracts, and domain-level errors.

### Application Layer
Contains use cases and application workflows. It coordinates business operations through abstractions without depending directly on infrastructure implementations.

### Infrastructure Layer
Contains technical implementations and external integrations, including Prisma repositories, Redis, BullMQ, logging, and monitoring.

### Presentation Layer
Contains Express routes, controllers, middleware, request validation, and HTTP response handling.

### Dependency Injection

Dependencies are assembled through a centralized composition root:

`src/container.ts`

Manual dependency injection keeps object construction explicit and makes application dependencies easier to understand and test.

### Architectural Style

The application uses a modular monolith rather than a distributed microservices architecture.

This provides:
- Clear module boundaries
- Centralized deployment
- Reduced operational complexity
- Independent background worker processes
- A foundation for future service extraction when justified by actual requirements

---

## Design Principles and Patterns

### SOLID

The codebase applies SOLID principles to maintain separation of concerns, dependency inversion, and manageable responsibilities.

Abstractions are introduced where they provide practical value rather than adding unnecessary complexity.

### Repository Pattern

Application use cases depend on repository contracts instead of directly accessing Prisma.

This isolates persistence details and supports independent unit testing.

### Strategy Pattern

Payment processing uses a common payment strategy interface with separate implementations for supported payment methods.

This allows payment behavior to be extended without distributing payment-specific conditional logic across the application.

### Factory Pattern

The payment factory centralizes payment strategy creation and uses exhaustive type checking to handle supported payment methods.

### Adapter Pattern

The PayPal adapter translates the application's payment interface into the interface expected by the external payment SDK.

This prevents provider-specific implementation details from leaking into the application layer.

### Transaction Management

Checkout operations use database transactions to maintain consistency across related operations.

The transaction includes:
- Cart retrieval
- Stock availability validation
- Conditional stock decrement
- Order creation
- Order item creation
- Cart cleanup

Conditional stock updates help prevent overselling during concurrent purchase requests.

---

## Authentication and Authorization

### Authentication
- Password hashing with Argon2
- JWT-based authentication
- Registration and login workflows
- Authentication middleware
- Protected API endpoints

### Authorization
- Role-based access control
- Admin authorization middleware
- Role-protected administrative operations

Authentication verifies the caller's identity, while authorization determines whether the caller has permission to perform an operation.

---

## Database

PostgreSQL is the primary source of truth for application data.

Prisma provides database access, schema management, and migrations.

The application uses relational data modeling for:
- Users
- Categories
- Products
- Carts
- Orders
- Order items

Important business operations use database constraints and transactions to preserve data integrity.

Prisma is currently pinned to version `7.10.1`.

The Prisma configuration is defined in:

`prisma7.config.ts`

The generated client is located in:

`src/generated/prisma`

---

## Redis and Caching

Redis provides caching and shared infrastructure capabilities.

The application uses `node-redis` for cache operations, while BullMQ uses `ioredis` connections.

### Cache Architecture

The application defines a cache abstraction:

`CacheService`

Its Redis implementation is:

`RedisCacheService`

This keeps application use cases independent from the underlying cache technology.

### Cache-Aside

Product data uses the Cache-Aside pattern:

1. Check Redis for the requested data.
2. Return the cached value if available.
3. Query PostgreSQL on a cache miss.
4. Store the result in Redis with a TTL.
5. Return the result.

### Cache Keys

| Data | Cache Key Pattern | TTL |
|---|---|---:|
| Product details | `products:detail:{id}` | 300 seconds |
| Product listings | `products:list:page:{page}:limit:{limit}` | 120 seconds |

### Cache Invalidation

Product updates invalidate:
- The corresponding product detail entry
- Related product listing entries

### Additional Redis Capabilities

The infrastructure and application design also cover:
- Redis Strings, Hashes, Lists, Sets, Sorted Sets, and Streams
- TTL and expiration
- RDB and AOF persistence
- Memory management and eviction policies
- Atomic operations
- MULTI / EXEC
- WATCH
- Lua scripting
- Pub/Sub
- Redis Streams and consumer groups
- Rate limiting primitives
- Distributed locking

Redis is not treated as the source of truth for orders, payments, or inventory. PostgreSQL remains authoritative for critical business data.

---

## Background Jobs and Queues

BullMQ provides asynchronous job processing backed by Redis.

The API and worker processes operate independently, allowing background processing capacity to scale separately from HTTP request handling.

### Implemented Capabilities

- Email job submission
- Background email processing
- Delayed jobs
- Recurring jobs
- Configurable worker concurrency
- Automatic retries
- Exponential backoff
- Failed job inspection
- Manual retry
- Idempotency protection

### Retry Configuration

The email queue uses:
- Three processing attempts
- Exponential backoff
- Completed job retention
- Failed job retention

### Worker Idempotency

The worker uses Redis-based idempotency protection with:
- Job lock acquisition
- Unique lock tokens
- Processed-job markers
- Atomic Lua scripts
- Ownership-verified lock release

Current default TTL values:
- Job lock: 60 seconds
- Processed marker: 24 hours

Redis-based idempotency reduces duplicate processing but does not guarantee exactly-once external side effects. Critical integrations should also use persistent idempotency records and provider-supported idempotency keys.

### Scheduling

Recurring jobs are registered using BullMQ Job Schedulers.

The scheduler and worker are separate processes:
- The scheduler registers recurring work.
- The worker executes queued jobs.

Delayed execution depends on worker availability and system load; it is not guaranteed to occur at an exact millisecond.

---

## Production Infrastructure

The production deployment configuration is defined in:

`docker-compose.production.yml`

### Services

| Service | Responsibility |
|---|---|
| PostgreSQL | Primary relational database |
| Redis | Cache and queue infrastructure |
| Migration | Database migration execution |
| API | HTTP application |
| Email Worker | Background job processing |
| Prometheus | Metrics collection |
| Grafana | Dashboards and alerting |
| Loki | Log aggregation |
| Alloy | Container log collection |

### Docker Image

The application uses a multi-stage Dockerfile.

The build stage:
- Installs dependencies
- Generates the Prisma client
- Compiles TypeScript

The production stage:
- Uses a Node.js Alpine image
- Installs production dependencies
- Copies compiled application files
- Configures a health check

Build-time database configuration is passed through Docker BuildKit secrets rather than being embedded in the image.

### Health Checks

The API container exposes a health check through:

`/health`

PostgreSQL and application dependencies have their own service-level health and startup dependencies in the Compose configuration.

---

## Observability

### Structured Logging

Pino provides structured application logs.

Configured capabilities include:
- Configurable log levels
- ISO timestamps
- Service and environment labels
- Sensitive-field redaction
- Readable development output
- Structured production output

Passwords, tokens, authorization headers, and other sensitive values must not be exposed in logs.

### Metrics

Prometheus collects Node.js runtime metrics through a dedicated metrics server.

Metrics endpoint:

`/metrics`

Default metrics include runtime and process-level information.

Prometheus scrapes the API metrics target.

### Dashboards

Grafana provides dashboards and log exploration.

Local production endpoint:

`http://localhost:3001`

### Log Aggregation

Grafana Alloy collects Docker container logs and forwards them to Loki.

Example LogQL queries:

```logql
{job="docker"}
```

Filter logs containing errors:

```logql
{job="docker"} |= "error"
```

### Alerting

Grafana monitors API availability using:

```promql
up{job="backend-api"}
```

An alert rule detects when Prometheus can no longer reach the API.

Telegram is configured as a notification contact point for alert and recovery notifications.

### Observability Scope

Currently implemented:
- Structured logging
- Node.js runtime metrics
- Prometheus scraping
- Grafana dashboards
- Loki log aggregation
- Alloy log collection
- API availability alerting
- Telegram notifications

Potential extensions:
- HTTP request metrics
- Database performance metrics
- Redis metrics
- BullMQ queue metrics
- Distributed tracing
- Centralized application error handling

---

## API Documentation

Swagger / OpenAPI documentation is available through:

`/api-docs`

### Main Route Groups

| Endpoint | Description |
|---|---|
| `/health` | Application health check |
| `/users` | User management |
| `/auth` | Authentication |
| `/admin` | Administrative operations |
| `/categories` | Category management |
| `/products` | Product management |
| `/cart` | Shopping cart |
| `/orders` | Order management |
| `/jobs` | Background job submission |
| `/job-monitor` | Background job monitoring and retry |
| `/api-docs` | Swagger documentation |

Refer to the API documentation for endpoint schemas and request details.

---

## Configuration

The application uses environment variables for configuration.

Create a local environment file:

```bash
cp .env.example .env
```

Important configuration variables include:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Runtime environment |
| `PORT` | API port |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | JWT expiration |
| `LOG_LEVEL` | Application log level |
| `SERVICE_NAME` | Service identifier |
| `GRAFANA_ADMIN_PASSWORD` | Grafana administrator password |

Use secure, environment-specific values for all credentials.

Never commit `.env` or expose production secrets in logs, images, or source control.

---

## Getting Started

### Prerequisites

- Node.js
- npm
- Docker Desktop
- Git

### Clone the Repository

```bash
git clone git@github-b1:burakkucukali1/backend-engineering-lab.git
cd backend-engineering-lab
```

The SSH alias above is specific to the original development environment. Use the repository HTTPS URL if that alias is not configured on your machine.

### Install Dependencies

```bash
npm ci
```

### Configure Environment Variables

```bash
cp .env.example .env
```

Configure your local PostgreSQL, Redis, and application credentials in `.env`.

### Start Infrastructure

```bash
docker compose up -d
```

Ensure PostgreSQL and Redis are healthy before starting the application.

### Run Database Migrations

```bash
npx prisma migrate dev
```

### Start the API

```bash
npm run dev
```

The API is available at:

`http://localhost:3000`

### Run Tests

```bash
npm test
```

### Build the Application

```bash
npm run build
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the API in development mode |
| `npm run build` | Compile the application |
| `npm start` | Start the compiled API |
| `npm test` | Run the test suite |
| `npm run worker:email` | Start the email worker |
| `npm run scheduler:email` | Register the email scheduler |

Workers and schedulers are independent processes and should be started separately when required.

---

## Additional Architecture Work

Event-driven architecture components were implemented in a separate repository to keep the main application focused on its modular monolith architecture.

That separate implementation includes:
- RabbitMQ
- Event publishing and consuming
- ACK and NACK
- Retry queues
- Dead Letter Queues
- Message redelivery
- Transactional Outbox Pattern
- Idempotent Consumers
- At-least-once delivery semantics

These components are not part of the main application's current runtime architecture.

---

## Roadmap

The following capabilities are planned or under development:

- AI-powered product recommendations
- AI-generated product descriptions
- Natural-language product comparisons
- OpenAI API integration
- Structured AI responses with schema validation
- AI tool calling with backend-controlled catalog access
- Streaming AI responses
- MCP server integration
- CI/CD pipeline
- Additional production observability
- Further hardening of the e-commerce backend

---

## Engineering Principles

The application prioritizes maintainability, data integrity, security, and operational visibility.

Key principles:

1. Keep business logic independent from infrastructure implementations.
2. Use abstractions where they provide meaningful architectural value.
3. Keep PostgreSQL as the source of truth for critical business data.
4. Use transactions for operations requiring atomicity.
5. Treat Redis as a cache and coordination layer.
6. Use background queues for asynchronous workloads.
7. Design workers to tolerate retries and duplicate delivery.
8. Validate external input and verify external output.
9. Keep secrets outside source control and container images.
10. Make application behavior observable through logs, metrics, and alerts.
11. Prefer clear module boundaries over premature microservice decomposition.
12. Choose implementation strategies based on explicit trade-offs and operational requirements.

---

## License

No license has been specified yet.
