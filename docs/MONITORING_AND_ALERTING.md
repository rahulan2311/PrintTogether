# PrintTogether V1 — Monitoring & Alerting (Stage H)

## Actuator Health Indicators
- `/api/health` — lightweight liveness probe (`PrintTogether`, `UP`).
- `/actuator/health` — includes:
  - `db` (MySQL 8.4 connection)
  - `privateStorage` (`StorageHealthIndicator`: UP/DOWN + provider name only, never paths/secrets)
  - `paymentGateway` (`PaymentReadinessHealthIndicator`: configured flag + provider name only)
- `management.endpoint.health.show-details: never` in `prod`.

## Recommended Alerts (Configure in UptimeRobot / Better Stack / Grafana)
1. `/api/health` non-200 for > 2 minutes (Critical).
2. `/actuator/health` DOWN (Critical).
3. Disk usage > 80% on `/var/lib/printtogether/uploads` or backup volume (Warning).
4. HTTP 5xx rate > 2% over 5 minutes (High).
5. Repeated `429` OTP bursts or Razorpay webhook signature rejections (Security alert).
6. Backup cron missed > 26 hours (High).
