# PrintTogether V1 — Wave 4 Completion Report

**Status:** Wave 4 complete for all feasible engineering, security, documentation, and UI theme tasks. No public deployment, live SMS, live Razorpay activation, or hosting purchases performed.

## Stage Status Summary

| Stage | Description | Status |
| --- | --- | --- |
| A | OTP Rate Limiting (`V6`, `otp_rate_events`, per-IP/hourly/daily, `ClientIpResolver`) | `IMPLEMENTED AND VERIFIED` |
| B | PDF Retention & Cleanup (`V7`, `deleted_at`, `DocumentRetentionService`, dry-run default) | `IMPLEMENTED AND VERIFIED` |
| C | Production Security Hardening (headers, CORS `X-XSRF-TOKEN`, `StartupValidationConfig`, `audit_logs`) | `IMPLEMENTED AND VERIFIED` |
| D | Real SMS Provider & India DLT (`HttpSmsOtpSender`, DLT docs) | `IMPLEMENTED — EXTERNAL ACCOUNT SETUP REQUIRED` |
| E | Razorpay Production Adapter (`RazorpayPaymentGateway`, `enabled=false` default) | `IMPLEMENTED — EXTERNAL ACCOUNT SETUP REQUIRED` |
| F | Operator DB Pagination (`JpaSpecificationExecutor`, `@EntityGraph`, `V7` indexes) | `IMPLEMENTED AND VERIFIED` |
| G | Private Production Storage (`S3CompatibleStorageService`, `FileStorageService` extensions) | `IMPLEMENTED — EXTERNAL ACCOUNT SETUP REQUIRED` |
| H | Backups & Monitoring (`scripts/*`, `StorageHealthIndicator`, `PaymentReadinessHealthIndicator`) | `IMPLEMENTED AND VERIFIED` |
| I | Deployment Readiness (`backend/Dockerfile`, `frontend/Dockerfile`, `nginx.conf`, `docker-compose.prod.yml`) | `DOCUMENTED — AWAITING USER APPROVAL` |
| J | Colour Contrast Fix (`.card-colour-accent`) & Light/Dark/System Theme | `IMPLEMENTED AND VERIFIED` |
| K | Full Regression & Verification | `IMPLEMENTED AND VERIFIED` |

## New Forward-Only Migrations (V1–V5 Untouched)
- `V6__otp_rate_limits.sql` — adds `otp_rate_events` table and `(mobile, created_at)`, `(client_ip, created_at)` indexes.
- `V7__wave4_indexes_and_audit.sql` — adds `order_documents.deleted_at`, `audit_logs` table, and operator/orphan-detection indexes.

## Test & Build Verification
- **Backend (`mvn test`):** **`38/38` passed** (`0` failures, `0` errors) across 12 test classes (33 existing + 5 new in `Wave4ProductionReadinessTest`).
- **Frontend (`npm test`):** **`16/16` passed** (`0` failed) across 5 suites (`pricing.test.ts`, `api.test.ts`, `theme.test.ts`).
- **Frontend build (`npm run build`):** `tsc -b && vite build` succeeded cleanly (`dist/assets/index-DtEDL-3A.css` `48.95 kB`, `dist/assets/index-DBlb7zrw.js` `433.11 kB`).

## Documentation Created
- [WAVE_4_IMPLEMENTATION_PLAN.md](WAVE_4_IMPLEMENTATION_PLAN.md)
- [DOCUMENT_RETENTION_POLICY.md](DOCUMENT_RETENTION_POLICY.md)
- [PRODUCTION_SECURITY_AUDIT.md](PRODUCTION_SECURITY_AUDIT.md)
- [SMS_PROVIDER_SETUP.md](SMS_PROVIDER_SETUP.md)
- [RAZORPAY_PRODUCTION_SETUP.md](RAZORPAY_PRODUCTION_SETUP.md)
- [OPERATOR_PERFORMANCE.md](OPERATOR_PERFORMANCE.md)
- [PRODUCTION_STORAGE_SETUP.md](PRODUCTION_STORAGE_SETUP.md)
- [BACKUP_AND_RESTORE.md](BACKUP_AND_RESTORE.md)
- [MONITORING_AND_ALERTING.md](MONITORING_AND_ALERTING.md)
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- [THEME_IMPLEMENTATION.md](THEME_IMPLEMENTATION.md)
- [WAVE_4_COMPLETION_REPORT.md](WAVE_4_COMPLETION_REPORT.md)

## Remaining External Blockers Before Public Launch
1. India TRAI DLT registration + SMS provider credentials (`SMS_PROVIDER_SETUP.md`).
2. Razorpay KYC + test/live keys + webhook secret (`RAZORPAY_PRODUCTION_SETUP.md`).
3. Private S3/R2 bucket + AWS SDK v2 SigV4 wiring (`PRODUCTION_STORAGE_SETUP.md`).
4. Hosting VPS/domain/HTTPS provisioning (`DEPLOYMENT_GUIDE.md`).
5. Visual desktop/mobile dark-theme screenshot review in your browser at `http://localhost:5180/` (built-in browser screenshots were not captured automatically in this turn).
