# PrintTogether — Project Architecture

## 1. Architectural Style: Modular Monolith

PrintTogether is built as a **modular monolith** to keep development, testing, deployment, and operations simple while preserving clear internal boundaries so features can evolve cleanly over time.

- **Backend:** Single Spring Boot 3.x (Java 21) application backed by MySQL 8.4 and Flyway migrations.
- **Frontend:** Single React + TypeScript + Vite + Tailwind CSS SPA communicating with the backend over JSON REST APIs under `/api`.
- **Database migrations:** Managed exclusively through versioned Flyway scripts (`src/main/resources/db/migration/`). Hibernate runs with `ddl-auto: validate` in `dev` so entity mappings never silently drift from migrations.

## 2. Backend Package Organization (`com.printtogether`)

| Package | Responsibility |
| --- | --- |
| `config` | Application-wide configuration (CORS, Jackson, async executors, typed properties). |
| `controller` | REST API controllers handling HTTP request/response mapping. |
| `dto` | Request and response data transfer objects (records). |
| `entity` | JPA entities representing persistent domain state. |
| `exception` | Custom domain exceptions and centralized JSON error handling (`GlobalExceptionHandler`). |
| `payment` | Payment provider interfaces and implementations (decoupled from core order logic). |
| `repository` | Spring Data JPA repository interfaces. |
| `security` | Spring Security filter chain, authentication/authorization configuration (foundation only in Phase 1). |
| `service` | Core business logic and transaction boundaries. |
| `storage` | File storage abstractions and implementations (e.g., local filesystem in V1, cloud object storage later). |

### Phase 1 Foundation Endpoints

- `GET /api/health` — Returns `{ "application": "PrintTogether", "status": "UP" }`.
- `GET /actuator/health` and `GET /actuator/info` — Spring Boot Actuator health/info endpoints.

All other endpoints are denied by default in `SecurityConfig` until authentication and authorization are implemented in a later phase.

## 3. Version 1.0 Scope (Single Family-Operated Printer)

Version 1.0 serves local customers using a single printer operated by our family:

- Customer document upload (PDF) and print option selection (copies, color/B&W, duplex, paper size).
- Server-side price calculation and order placement.
- Payment integration via the `payment` abstraction.
- Order status workflow and pickup coordination.
- Admin dashboard for managing incoming print jobs and updating pricing/availability.

## 4. Future Direction: Version 2.0 Nearby-Printer Marketplace

Version 2.0 will extend PrintTogether from a single operator into a **local multi-partner printing marketplace**, allowing nearby home-printer owners to register as partners and fulfill customer orders.

> **Note:** None of the marketplace capabilities below are implemented in Phase 1. They are documented to guide clean modeling and avoid coupling Version 1.0 assumptions deep into the codebase.

### Key Version 2.0 Concepts

1. **Printer Partners (`Partner` / `PrintProvider`)**
   - Nearby printer owners register, verify identity/location, and configure capabilities (color vs. B&W, duplex, paper sizes, max daily capacity, operating hours, availability status).
   - Version 1.0's family printer is naturally represented as the initial default partner record when migrating to Version 2.0.

2. **Partner-Specific Pricing**
   - Pricing rules move from a single global rate card to partner-scoped pricing tables (e.g., per-page B&W, color, duplex discount, binding fees), with optional platform-level guardrails or defaults.

3. **Service Areas & Discovery**
   - Partners define pickup locations and service areas (postal codes, radius, or geofence).
   - Customers discover eligible nearby partners based on location, capabilities, turnaround time, and price.

4. **Order Routing & Ownership**
   - Orders carry a `partner_id` foreign key referencing the fulfilling provider.
   - Order lifecycle adds partner acceptance/rejection, handoff, and dispute handling.

5. **Commissions & Payouts**
   - Each completed order records gross subtotal, platform commission rate/amount, taxes, and net partner payout.
   - The `payment` module evolves to support split payments or scheduled partner settlements alongside an immutable payout ledger.

6. **File Storage & Access Control**
   - Uploaded documents in the `storage` module remain strictly scoped so only the owning customer and the assigned fulfilling partner can access files, with automatic retention/deletion after order completion.

### Design Principles for Smooth V1 → V2 Evolution

- Keep external integrations behind interfaces (`payment`, `storage`) rather than calling SDKs or filesystem APIs directly from controllers or business services.
- Avoid hardcoding single-operator assumptions in DTOs and database schema once domain modeling begins (for example, keeping pricing and order fulfillment cleanly encapsulated in services).
- Use Flyway migrations for all schema evolution so migrating V1 data into a V2 multi-partner schema is repeatable and auditable.
- Centralize error handling (`GlobalExceptionHandler`) and validation early so API contracts stay consistent as new modules are added.
