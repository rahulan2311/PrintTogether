# PrintTogether V1 — API Contracts & Wave 0 Coordination Spec

> **Status:** Wave 0 contract (pending approval before Wave 1 implementation).  
> **Scope:** PrintTogether Version 1.0 only (single family-operated printer, Tambaram West home pickup, no V2 marketplace features).  
> **Base Path:** `/api`  
> **Content Type:** `application/json` (except multipart PDF uploads and binary PDF downloads).

---

## 1. Authentication, Session & CSRF Contract

PrintTogether uses **Spring Security server-side HTTP sessions with HttpOnly cookies** — **no JWTs**, and **no authentication tokens in `localStorage` or `sessionStorage`**.

### Cookie & Session Settings
| Setting | Dev (`application-dev.yml`) | Prod (`application-prod.yml`) |
| --- | --- | --- |
| Cookie name | `PT_SESSION` | `PT_SESSION` |
| `HttpOnly` | `true` | `true` |
| `Secure` | `false` (HTTP localhost) | `true` (HTTPS only) |
| `SameSite` | `Lax` | `Lax` |
| Session timeout | `24h` (customer) / `12h` (operator) | `24h` (customer) / `12h` (operator) |
| Session fixation | `changeSessionId()` on login | `changeSessionId()` on login |
| Logout | Invalidate server session + clear `PT_SESSION` | Invalidate server session + clear `PT_SESSION` |

### CSRF Protection
- Enabled globally via Spring Security `CookieCsrfTokenRepository.withHttpOnlyFalse()` (SPA reads `XSRF-TOKEN` cookie and echoes it in the **`X-XSRF-TOKEN`** header on all `POST`, `PUT`, `PATCH`, and `DELETE` requests).
- Frontend calls **`GET /api/csrf`** on initial load (or reads the cookie when set) before submitting state-changing requests.
- **Exception:** `POST /api/webhooks/razorpay` is CSRF-exempt and authenticated strictly via **Razorpay HMAC-SHA256 webhook signature** (`X-Razorpay-Signature`).
- All frontend `fetch()` calls must use `credentials: 'include'`.

### Role Separation
- `ROLE_CUSTOMER` — Mobile OTP authenticated customer. Can access **only** their own orders, documents, and profile.
- `ROLE_OPERATOR` — Username/password authenticated family operator (mother / brother accounts). Can access `/api/operator/**`. No public operator registration exists.
- Unauthenticated access to protected routes → **`401 Unauthorized`**.
- Wrong role (e.g., `ROLE_CUSTOMER` calling `/api/operator/**`) → **`403 Forbidden`**.

### Standard Error Response (`ApiErrorResponse`)
```json
{
  "timestamp": "2026-12-26T09:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/auth/otp/request",
  "fieldErrors": {
    "mobile": "Enter a valid 10-digit Indian mobile number."
  }
}
```

---

## 2. Shared Enums

- `UserRole`: `CUSTOMER` | `OPERATOR`
- `OrderStatus`: `AWAITING_PAYMENT` | `PAID` | `PROCESSING` | `READY_FOR_PICKUP` | `COLLECTED` | `CANCELLED` | `REFUND_PENDING`
- `PaymentStatus`: `PENDING` | `VERIFIED` | `FAILED` | `REFUND_PENDING` | `REFUNDED`
- `ColorMode`: `BW` | `COLOR`
- `PageSelection`: `ALL` | `CUSTOM`
- `PrintSides`: `SINGLE` | `DOUBLE`

---

## 3. API Endpoints & DTO Contracts

### 3.1 Public & CSRF
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check (`{"application":"PrintTogether","status":"UP"}`) |
| `GET` | `/api/csrf` | Public | Ensures `XSRF-TOKEN` cookie is issued (`204 No Content`) |
| `GET` | `/api/public/info` | Public | Business metadata only — **never** includes private pickup address or instructions |

`PublicBusinessInfoResponse`:
```json
{
  "businessName": "PrintTogether",
  "publicPickupArea": "Home pickup available in Tambaram West.",
  "businessHours": "6:00 AM - 12:00 Midnight (Daily)",
  "bwRatePerSide": 3.00,
  "colorRatePerSide": 10.00,
  "minimumOrderAmount": 10.00,
  "acceptingOrders": true
}
```

### 3.2 Customer Authentication (Workstream A)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/otp/request` | Public + CSRF | Create 6-digit OTP challenge (5-min expiry, 30s resend cooldown, rate limited) |
| `POST` | `/api/auth/otp/verify` | Public + CSRF | Verify OTP (single-use, attempt-limited), create customer if new, establish `ROLE_CUSTOMER` session |
| `POST` | `/api/auth/logout` | `ROLE_CUSTOMER` + CSRF | Invalidate session & clear cookie |
| `GET` | `/api/me` | `ROLE_CUSTOMER` | Current customer profile |
| `PUT` | `/api/me` | `ROLE_CUSTOMER` + CSRF | Update customer `fullName` / optional `email` |

- `OtpRequestDto`: `{ "mobile": "9845011223" }` (normalized to `+919845011223`)
- `OtpRequestResponse`: `{ "mobile": "+919845011223", "expiresInSeconds": 300, "resendAfterSeconds": 30, "message": "OTP sent." }` *(no OTP value in prod responses or prod logs)*
- `OtpVerifyDto`: `{ "mobile": "9845011223", "otp": "123456" }`
- `CustomerProfileDto`: `{ "id": 1, "role": "CUSTOMER", "fullName": "Ananya Verma", "mobile": "+919845011223", "email": null, "profileComplete": true }`

### 3.3 Operator Authentication (Workstream B)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/operator/auth/login` | Public + CSRF | Verify operator identifier (mobile/email) + BCrypt password, establish `ROLE_OPERATOR` session |
| `POST` | `/api/operator/auth/logout` | `ROLE_OPERATOR` + CSRF | Invalidate operator session & clear cookie |
| `GET` | `/api/operator/me` | `ROLE_OPERATOR` | Current operator profile |

- `OperatorLoginRequest`: `{ "identifier": "9876500100", "password": "..." }`
- `OperatorProfileDto`: `{ "id": 2, "role": "OPERATOR", "fullName": "Operator Name", "mobile": "+919876500100" }`
- Operator accounts (mother & brother) are initialized via environment variables only — **no public registration** and **no hardcoded passwords**.

### 3.4 Pricing Estimation (Workstream D)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/orders/estimate` | Public or `ROLE_CUSTOMER` + CSRF | Server-side calculation preview |

- **Pricing rules (immutable):** B&W = ₹3/printed side, Colour = ₹10/printed side, Minimum order = ₹10.
- Duplex reduces **estimated paper sheets** (`ceil(docPages / 2)` per doc copy), **never** chargeable printed sides.
- Common order-level preferences apply uniformly to every PDF in the order.

`PriceEstimateRequest`:
```json
{
  "pageCounts": [12, 2],
  "colorMode": "BW",
  "pageSelection": "ALL",
  "customPageRange": null,
  "copies": 1,
  "printSides": "DOUBLE"
}
```
`PriceEstimateResponse`:
```json
{
  "documentCount": 2,
  "totalSourcePages": 14,
  "selectedPagesTotal": 14,
  "copies": 1,
  "colorMode": "BW",
  "printSides": "DOUBLE",
  "ratePerSide": 3.00,
  "printedSides": 14,
  "estimatedSheets": 7,
  "subtotal": 42.00,
  "minimumOrderAmount": 10.00,
  "minimumOrderAdjustment": 0.00,
  "meetsMinimum": true,
  "finalTotal": 42.00
}
```

### 3.5 Documents & Private Storage (Workstream C)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/orders/{orderCode}/documents` | `ROLE_CUSTOMER` (owner) + CSRF | Multipart PDF upload (`file`). Validates `%PDF-` magic bytes, content type, size limit (25 MB), PDFBox parse & exact page count |
| `DELETE` | `/api/orders/{orderCode}/documents/{docId}` | `ROLE_CUSTOMER` (owner) + CSRF | Remove document while order is still `AWAITING_PAYMENT` |
| `GET` | `/api/operator/orders/{orderCode}/documents/{docId}/download` | `ROLE_OPERATOR` | Stream private PDF (`Content-Disposition: attachment`) |

- Files are stored outside webroot using UUID `storage_key`s (no user-supplied paths).

### 3.6 Orders & Lifecycle (Workstream E)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/orders` | `ROLE_CUSTOMER` + CSRF | Create draft order (`AWAITING_PAYMENT` / `PENDING`) with common order-level print preferences |
| `GET` | `/api/orders` | `ROLE_CUSTOMER` | List only the authenticated customer's orders |
| `GET` | `/api/orders/{orderCode}` | `ROLE_CUSTOMER` (owner) | Order detail + documents + timeline + price snapshot |
| `POST` | `/api/orders/{orderCode}/cancel` | `ROLE_CUSTOMER` (owner) + CSRF | Cancel before printing begins (moves to `CANCELLED` or `REFUND_PENDING` if already paid) |

**Pickup Privacy Rule (Server-Enforced):**
`privatePickupAddress` and `privatePickupInstructions` are included in `OrderDetailResponse` **ONLY** when:
`paymentStatus == VERIFIED && orderStatus NOT IN (AWAITING_PAYMENT, CANCELLED, REFUND_PENDING)`.  
Otherwise they are **`null`** / omitted and only `publicPickupArea` is returned.

### 3.7 Payments & Webhooks (Workstream F)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/orders/{orderCode}/payments/create` | `ROLE_CUSTOMER` (owner) + CSRF | Create payment order via `PaymentGateway` (dev mock or Razorpay test mode) |
| `POST` | `/api/orders/{orderCode}/payments/verify` | `ROLE_CUSTOMER` (owner) + CSRF | Verify payment signature server-side; idempotently mark `PAID` / `VERIFIED` |
| `POST` | `/api/webhooks/razorpay` | HMAC signature (CSRF exempt) | Idempotent Razorpay webhook handler |

### 3.8 Operator Workspace (Workstream G)
| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/operator/dashboard` | `ROLE_OPERATOR` | Today's orders, pending, processing, ready, today's verified revenue, total customers |
| `GET` | `/api/operator/orders` | `ROLE_OPERATOR` | Paginated orders with `q`, `status`, `paymentStatus`, `date` filters |
| `GET` | `/api/operator/orders/{orderCode}` | `ROLE_OPERATOR` | Full order workspace detail (customer, payment, PDFs, specs, price, history) |
| `POST` | `/api/operator/orders/{orderCode}/status` | `ROLE_OPERATOR` + CSRF | Strict transition: `PAID → PROCESSING → READY_FOR_PICKUP → COLLECTED` |
| `POST` | `/api/operator/orders/{orderCode}/cancel` | `ROLE_OPERATOR` + CSRF | Cancel with required reason (`REFUND_PENDING` if paid) |
| `GET` | `/api/operator/customers` | `ROLE_OPERATOR` | Searchable customer directory & order history |
| `GET` | `/api/operator/reports` | `ROLE_OPERATOR` | Daily/weekly/monthly revenue, B&W vs Colour split, avg order value |
| `GET` | `/api/operator/settings` | `ROLE_OPERATOR` | Full settings (including private address & instructions) |
| `PUT` | `/api/operator/settings` | `ROLE_OPERATOR` + CSRF | Update business hours, pickup details, rates, `acceptingOrders` |

---

## 4. Security & File Ownership Rules

| Path / Module | Single Owner | Rule |
| --- | --- | --- |
| `backend/pom.xml` | Coordinator (Wave 0) | No parallel edits during Wave 1. |
| `backend/.../security/SecurityConfig.java` | **Workstream B** | Single writer; all other workstreams submit route rules through B. |
| `backend/.../db/migration/V1__`, `V2__`, `V3__` | **Immutable** | Never modify applied migrations. Coordinator assigns `V4__+`. |
| `backend/.../controller/CsrfController.java` | Workstream B | Exposes `GET /api/csrf`. |
| `backend/.../service/OtpService.java`, `otp/**`, `CustomerAuth*` | Workstream A | Owns `OtpSender` interface + dev mock sender. |
| `backend/.../service/OperatorAuth*`, `OperatorBootstrap*` | Workstream B | Owns `PasswordEncoder` (BCrypt), session filter/config, operator seeding. |
| `backend/.../storage/**` | Workstream C | Owns `FileStorageService`, local disk impl, PDFBox validation. |
| `backend/.../service/PricingService.java` | Workstream D | Pure server-side pricing engine + parity tests. |
| `backend/.../payment/**` | Workstream F | Owns `PaymentGateway`, dev mock gateway, Razorpay test-mode verifier. |
| `backend/.../service/OrderService.java`, `OrderController.java` | Workstream E (Wave 2) | Orchestrates A/B/C/D/F. |
| `backend/.../controller/Operator*Controller.java` | Workstream G (Wave 2) | Dashboard, orders, customers, reports, settings. |
| `frontend/src/**` | **Frozen in Waves 0–2** | Zero UI edits until Wave 3. |

---

## 5. Exact Wave 1 Task Assignments

| Workstream | Task Summary | Key Tests Required |
| --- | --- | --- |
| **A** | `OtpSender` interface, dev-only `LoggingMockOtpSender` (active in `dev`/`test` only, never `prod`), `OtpService` (5-min expiry, 30s cooldown, single-use, max 5 attempts, simple rate limit), `CustomerAuthController` (`/api/auth/otp/request`, `/verify`, `/logout`, `/api/me`). | Expired OTP, wrong OTP, reused OTP, cooldown, attempt lockout, new vs returning customer, `/api/me` session check. |
| **B** | `PasswordEncoder` (BCrypt), `OperatorBootstrap` (env-driven mother & brother accounts, skipped when unset), `OperatorAuthController`, `CsrfController`, and updated `SecurityConfig` with HttpOnly `PT_SESSION`, `SameSite=Lax`, `CookieCsrfTokenRepository`, `changeSessionId()`, and strict `ROLE_CUSTOMER` / `ROLE_OPERATOR` matchers. | Valid/invalid operator login, `401` unauthenticated, `403` wrong role, CSRF missing → `403`, logout invalidates session. |
| **C** | `FileStorageService` interface, `LocalFileStorageService` (`app.storage.local-dir`, default `./uploads`, UUID keys, path-traversal check), `PdfValidationService` (`%PDF-` magic bytes, 25 MB limit, Apache PDFBox page count). | Reject non-PDF, spoofed extension, oversized file, corrupt PDF, path traversal, exact PDFBox page count. |
| **D** | `PricingService` implementing ₹3 B&W / ₹10 Colour / ₹10 min, duplex sheets vs printed sides, uniform order-level custom page range parsing & validation. | Full parity with `frontend/src/lib/pricing.test.ts` (all edge cases). |
| **F** | `PaymentGateway` interface, dev-only `MockPaymentGateway`, `RazorpaySignatureVerifier` (HMAC-SHA256 using env secret), contract DTOs for create/verify/webhook (no live keys). | Mock success/failure, valid/invalid HMAC signature, idempotent duplicate payment detection. |
| **J0** | `application-prod.yml` template (`Secure` cookies, strict CORS, actuator locked down, no dev mock beans) + `docs/BACKUP_AND_DEPLOY.md`. | Profile config smoke check (no secrets hardcoded). |
