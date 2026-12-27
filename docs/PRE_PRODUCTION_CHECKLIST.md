# PrintTogether V1 — Mandatory Pre-Production Launch Checklist

> These items are intentionally deferred until Wave 4 (before opening PrintTogether to public traffic and real SMS/payment costs).

## 1. OTP Rate Limiting (HIGH — Required Before Live SMS)
- **Per-IP OTP rate limiting:** Enforce a sliding-window limit per client IP on `POST /api/auth/otp/request` and `POST /api/auth/otp/verify` (e.g., max 10 requests / 15 min per IP; configure trusted proxy headers so `X-Forwarded-For` cannot be spoofed).
- **Hourly & daily per-mobile OTP limits:** Enforce DB-backed or Redis-backed quotas (e.g., max 5 OTPs/hour and 10 OTPs/day per normalized mobile number) in addition to the existing 30-second resend cooldown and 5-attempt lockout.
- **Production SMS provider:** Replace `LoggingMockOtpSender` with a DLT-registered Indian SMS adapter. Verify `LoggingMockOtpSender` cannot load under `SPRING_PROFILES_ACTIVE=prod`.

## 2. Private PDF Retention & Safe Cleanup (MEDIUM — Required Before Public Launch)
- **Scheduled retention job:** Implement a daily `@Scheduled` cleanup task that deletes stored PDFs **7 days after** an order reaches a terminal state (`COLLECTED` or `CANCELLED`).
- **Active-order safety rule:** NEVER delete documents belonging to orders in `AWAITING_PAYMENT`, `PAID`, `PROCESSING`, `READY_FOR_PICKUP`, or `REFUND_PENDING`.
- **Auditability:** Preserve order metadata, price snapshots, and payment records in MySQL for accounting even after the binary PDF file is purged.

## 3. Razorpay Webhook & Live Cutover
- Verify live webhook endpoint uses HTTPS and validates `X-Razorpay-Signature` with constant-time HMAC-SHA256 before mutating order state.
- Confirm duplicate webhook deliveries are idempotent (never double-process or double-refund).
- Never allow browser redirects alone to mark an order `PAID`.

## 4. Production Infrastructure & Secrets
- Confirm strong unique passwords/secrets for MySQL, operator accounts (`OPERATOR_1_*`, `OPERATOR_2_*`), and Razorpay keys.
- Confirm `PT_SESSION` has `HttpOnly=true`, `Secure=true`, `SameSite=Lax`.
- Confirm daily MySQL backups and off-host restore tests are active.
