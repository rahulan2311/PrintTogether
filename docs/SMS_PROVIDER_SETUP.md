# PrintTogether V1 — SMS Provider & India DLT Setup (Stage D)

**Status:** `IMPLEMENTED — EXTERNAL ACCOUNT SETUP REQUIRED`

## Architecture
- `OtpSender` interface decouples OTP lifecycle from delivery.
- Dev/Test: `LoggingMockOtpSender` (`@Profile({"dev", "test"})`) logs OTP locally only.
- Production: `HttpSmsOtpSender` (`@Profile("!test")`, `@ConditionalOnProperty(name="app.sms.provider", havingValue="http")`) uses Java 21 `HttpClient`, timeouts, up to 3 retries, and **never logs OTP codes or API keys**.
- Production startup validator (`StartupValidationConfig`) blocks startup if `LoggingMockOtpSender` is active.

## Required Environment Variables
```env
APP_SMS_PROVIDER=http
APP_SMS_HTTP_ENDPOINT_URL=https://api.your-sms-provider.example/v1/send
APP_SMS_HTTP_API_KEY=<secret>
APP_SMS_HTTP_SENDER_ID=PRTGRT
APP_SMS_DLT_ENTITY_ID=<principal-entity-id>
APP_SMS_DLT_TEMPLATE_ID=<approved-template-id>
```

## India TRAI DLT Checklist
1. Register business as **Principal Entity** on a DLT portal (Vilpower / Jio TrueConnect / Airtel DLT / PingConnect).
2. Register a 6-character **Header / Sender ID** (e.g., `PRTGRT`).
3. Submit & approve the **OTP Template**:
   `Your PrintTogether login OTP is {#var#}. Valid for 5 minutes. Do not share.`
4. Create an account with a DLT-integrated SMS provider (MSG91, Fast2SMS, 2Factor, Kaleyra, etc.) and link your Entity ID, Sender ID, and Template ID.
5. Verify delivery to Jio, Airtel, Vi, and BSNL test numbers before disabling mock mode.
