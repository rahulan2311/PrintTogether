# PrintTogether V1 — Razorpay Production Setup (Stage E)

**Status:** `IMPLEMENTED — EXTERNAL ACCOUNT SETUP REQUIRED`

## Architecture
- `PaymentGateway` abstraction keeps `MockPaymentGateway` strictly in `@Profile({"dev", "test"})`.
- `RazorpayPaymentGateway` activates only when `app.razorpay.enabled=true` (defaults to `false`).
- Uses backend-only `keySecret` for order creation (`/v1/orders`) and constant-time HMAC-SHA256 verification.
- Webhook endpoint `/api/webhooks/razorpay` verifies signature against raw request body using `webhookSecret` and preserves Wave 2.1 `REQUIRES_NEW` idempotency.

## Required Environment Variables
```env
APP_RAZORPAY_ENABLED=true
RAZORPAY_KEY_ID=<rzp_live_key_id>
RAZORPAY_KEY_SECRET=<rzp_live_key_secret>
RAZORPAY_WEBHOOK_SECRET=<webhook_signing_secret>
```

## Setup Checklist (Do NOT enable live payments before approval)
1. Complete Razorpay KYC and bank account verification.
2. Generate test keys first; verify order creation, payment signature, failed payment, and duplicate webhook delivery.
3. Configure webhook URL: `https://<your-domain>/api/webhooks/razorpay`.
4. Subscribe to events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`.
5. Keep `APP_RAZORPAY_ENABLED=false` until explicit launch approval.
6. Reconcile daily against Razorpay Settlement reports for `VERIFIED` and `REFUND_PENDING` orders.
