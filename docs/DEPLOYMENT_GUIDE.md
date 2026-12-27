# PrintTogether V1 — Production Deployment Guide (Stage I)

**Status:** `DOCUMENTED — AWAITING USER APPROVAL` (no public deployment performed)

## Production Artifacts
- [backend/Dockerfile](../backend/Dockerfile) — Multi-stage Java 21 Temurin build, non-root runtime user, health check.
- [frontend/Dockerfile](../frontend/Dockerfile) — Multi-stage Node 24 build served by Nginx Alpine.
- [frontend/nginx.conf](../frontend/nginx.conf) — SPA fallback, strict `Cache-Control: no-store` on `/api/`, blocks direct `.pdf` access, security headers.
- [docker-compose.prod.yml](../docker-compose.prod.yml) — Env-driven production compose template.

## Hosting Options & Indicative Monthly Cost (India / Low Traffic V1)
| Option | Stack | Est. Cost / mo | Notes |
| --- | --- | --- | --- |
| **A. Single VPS (Recommended V1)** | Hetzner / DigitalOcean Bangalore 2 vCPU / 4 GB RAM + Docker Compose + Cloudflare DNS/SSL + R2 private bucket | ~₹600–₹1,200 | Simple for family V1, full control, HTTPS via Caddy/Nginx + Certbot |
| **B. Managed PaaS** | Railway / Render (Spring Boot + static React) + Managed MySQL | ~₹1,500–₹3,500 | Zero server patching, higher cost for always-on Java + MySQL |
| **C. Cloud Native** | AWS ECS/App Runner + RDS MySQL + S3 Mumbai | ~₹3,500–₹7,000+ | Best for V2 scale, unnecessary cost for V1 |

## Rollback Checklist
1. Keep previous Docker image tag before deploying.
2. Run forward-only Flyway migrations (never delete applied versions).
3. If health check fails after deploy, roll back container image immediately and inspect logs (never printing `.env` secrets).
