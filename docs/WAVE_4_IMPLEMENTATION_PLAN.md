# PrintTogether V1 — Wave 4 Implementation Plan

**Created:** 2026-12-27  
**Scope:** Production readiness for PrintTogether V1 (Stages A–K). No public deployment, live SMS, live payments, hosting purchases, or V2 marketplace features.

## Safeguards
- Flyway `V1–V5` are **immutable**. Wave 4 uses forward-only migrations `V6__otp_rate_limits.sql` and `V7__wave4_indexes_and_audit.sql`.
- Never reset MySQL or remove Docker volumes.
- Preserve existing test data and approved Minimal Glassmorphism UI.
- Keep `LoggingMockOtpSender` and `MockPaymentGateway` restricted to `@Profile({"dev", "test"})`.
- Never log OTPs, passwords, cookies, secrets, or PDF contents.

## Stage Execution Order & Ownership

| Stage | Scope | Key Files / Modules | Status |
| --- | --- | --- | --- |
| A | OTP Rate Limiting | `V6__otp_rate_limits.sql`, `OtpRateEvent`, `OtpRateEventRepository`, `ClientIpResolver`, `OtpService`, `CustomerAuthController`, `OtpRateLimitTest` | Implementing |
| B | PDF Retention & Cleanup | `V7__wave4_indexes_and_audit.sql`, `DocumentRetentionService`, `OrderDocument` (`deletedAt`), `FileStorageService`, `docs/DOCUMENT_RETENTION_POLICY.md` | Pending |
| C | Production Security Hardening | `SecurityConfig`, `CorsConfig`, `SecurityHeaders`, `AuditLog`, `AuditLogService`, `GlobalExceptionHandler`, `application-prod.yml`, `docs/PRODUCTION_SECURITY_AUDIT.md` | Pending |
| D | Real SMS Provider & India DLT | `HttpSmsOtpSender`, `StartupValidationConfig`, `docs/SMS_PROVIDER_SETUP.md` | Pending |
| E | Razorpay Production Integration | `RazorpayPaymentGateway`, `PaymentService`, `PaymentWebhookController`, `docs/RAZORPAY_PRODUCTION_SETUP.md` | Pending |
| F | Operator DB Pagination | `PrintOrderRepository` (JPA Specifications + fetch joins), `OperatorOrderService`, `V7` indexes, `docs/OPERATOR_PERFORMANCE.md` | Pending |
| G | Production Private Storage | `S3CompatibleStorageService`, `StorageHealthIndicator`, `FileStorageService` extensions, `docs/PRODUCTION_STORAGE_SETUP.md` | Pending |
| H | Backups & Monitoring | `scripts/backup-mysql.ps1`, `scripts/backup-mysql.sh`, `scripts/verify-restore.sh`, custom Actuator health indicators, `docs/BACKUP_AND_RESTORE.md`, `docs/MONITORING_AND_ALERTING.md` | Pending |
| I | Deployment Readiness | `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.prod.yml`, `docs/DEPLOYMENT_GUIDE.md` | Pending |
| J | Colour Contrast Fix & Dark Theme | `frontend/src/index.css`, `ThemeContext.tsx`, `ThemeToggle.tsx`, `HomePage.tsx`, `CustomerLayout.tsx`, `OperatorLayout.tsx`, `docs/THEME_IMPLEMENTATION.md` | Pending |
| K | Full Regression & E2E | Backend `mvn test`, Frontend `npm test`, `npm run build`, live MySQL 8.4 + E2E verification, `docs/WAVE_4_COMPLETION_REPORT.md` | Pending |

## Shared Coordination
- **SecurityConfig owner:** Stage C exclusively updates `SecurityConfig.java`.
- **Migration owner:** Coordinator exclusively owns `V6` and `V7` sequential numbering.
- **UI owner:** Stage J exclusively updates centralized theme tokens and the Colour Printing card contrast bug.
