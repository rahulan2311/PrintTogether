# PrintTogether V1 — Backup, Environment & Deployment Guide

> **Scope:** Operational runbook template for PrintTogether V1 (Workstream J0).  
> Never store real secrets, passwords, or private residential addresses in Git.

## 1. Required Production Environment Variables

| Variable | Purpose |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | Must be set to `prod` |
| `SERVER_PORT` | Backend HTTP port (default `8080`, behind HTTPS reverse proxy) |
| `DB_URL` | Full MySQL 8.4 JDBC URL with TLS enabled |
| `DB_USERNAME` / `DB_PASSWORD` | Dedicated least-privilege MySQL user |
| `CORS_ALLOWED_ORIGINS` | Exact HTTPS frontend origin (e.g. `https://printtogether.example.com`) |
| `STORAGE_LOCAL_DIR` | Private directory outside webroot (replace with S3/R2 adapter before scale) |
| `OPERATOR_1_NAME`, `OPERATOR_1_MOBILE`, `OPERATOR_1_PASSWORD` | First operator account (e.g., mother) |
| `OPERATOR_2_NAME`, `OPERATOR_2_MOBILE`, `OPERATOR_2_PASSWORD` | Second operator account (e.g., brother) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay credentials (test mode first; live only after KYC) |
| `SMS_*` | Production India DLT-registered SMS OTP provider credentials |

> **Safety:** In `prod`, `LoggingMockOtpSender` and `MockPaymentGateway` are **disabled** via `@Profile({"dev", "test"})`. The app will not leak OTPs or accept fake payments.

## 2. Session Cookie & HTTPS Requirements

- Production uses `PT_SESSION` with `HttpOnly=true`, `Secure=true`, `SameSite=Lax`.
- Serve both frontend and backend over **HTTPS** behind Nginx/Caddy/Cloudflare with `X-Forwarded-Proto: https` enabled (`server.forward-headers-strategy: native`).

## 3. MySQL 8.4 Backup Strategy

Run a daily compressed backup via cron/scheduled task:

```bash
mysqldump --single-transaction --routines --triggers \
  -u "$DB_USERNAME" -p"$DB_PASSWORD" "$DB_NAME" \
  | gzip > "/backups/printtogether_$(date +%Y%m%d_%H%M%S).sql.gz"
```

- Retain daily backups for **14 days** and weekly snapshots for **8 weeks**.
- Copy backups to encrypted off-host storage (S3/R2/Backblaze).
- Test restoring a backup to a temporary database monthly.

## 4. Document Retention

- Uploaded customer PDFs are private and must **never** be cached by the PWA service worker or served via public URLs.
- Schedule automatic deletion of PDFs **7 days after order collection or cancellation** while retaining order metadata & payment records for accounting.
