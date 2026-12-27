# PrintTogether V1 — Production Security Audit (Stage C)

## Confirmed Controls
- **Session cookies:** `PT_SESSION` (`HttpOnly`, `SameSite=Lax`, `Secure=true` in `prod`, `changeSessionId()` fixation protection, 12h prod timeout, invalidation on logout).
- **CSRF:** `CookieCsrfTokenRepository.withHttpOnlyFalse()` (`XSRF-TOKEN` / `X-XSRF-TOKEN`); only `/api/webhooks/razorpay` is exempted (HMAC-SHA256 verified against raw body). `CorsConfig` explicitly permits `X-XSRF-TOKEN`.
- **RBAC:** `/api/me`, `/api/auth/logout`, `/api/orders/**` require `ROLE_CUSTOMER`; `/api/operator/**` require `ROLE_OPERATOR`; unknown paths denied.
- **Security headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cache-Control: no-store`, and HSTS (`max-age=31536000; includeSubDomains`).
- **OTP hardening:** 6-digit `SecureRandom`, BCrypt hashed, 5-min expiry, 30s cooldown, 5-attempt lockout, single-use, operator numbers blocked, persistent `otp_rate_events` (per-IP, hourly, daily) returning HTTP `429`.
- **Startup fail-fast (`prod`):** `StartupValidationConfig` refuses startup if `LoggingMockOtpSender`, `MockPaymentGateway`, blank `CORS_ALLOWED_ORIGINS`, or wildcard `*` origin is active.
- **Pickup privacy:** Public endpoints return only `Home pickup available in Tambaram West.`; private address/instructions require confirmed paid non-cancelled order.
- **Audit logging:** `audit_logs` table records system retention events without secrets, OTPs, cookies, or PDF contents.
- **Actuator:** Only `health` and `info` exposed; `show-details: never` in `prod`.

## Remaining Pre-Launch Items
- Enable HTTPS/TLS termination at reverse proxy (Nginx / Cloudflare / load balancer).
- Configure real `CORS_ALLOWED_ORIGINS` (exact HTTPS domain).
- Provision India DLT SMS credentials, Razorpay live keys (after KYC), and private S3/R2 bucket credentials.
