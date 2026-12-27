# PrintTogether V1 — Operator Performance & DB Pagination (Stage F)

## Changes
- `PrintOrderRepository` now extends `JpaSpecificationExecutor<PrintOrder>` and uses `@EntityGraph(attributePaths = "customer")` on `findAll(Specification, Pageable)` to avoid N+1 customer queries.
- `OperatorOrderService.listOrders(...)` filters and paginates directly inside MySQL/H2 using JPA `Specification`:
  - `orderCode`, customer `fullName`, and `mobile` search
  - `orderStatus` and `paymentStatus`
  - `Asia/Kolkata` day-boundary date filter (`>= start`, `< start + 1 day`)
  - Include/exclude unpaid orders (paid-only queue by default)
  - Descending `createdAt` sort, max page size capped at `100`
- Forward-only indexes added in `V7__wave4_indexes_and_audit.sql`:
  - `idx_print_orders_created_at`
  - `idx_print_orders_status_payment_created`
  - `idx_order_documents_storage_key`
