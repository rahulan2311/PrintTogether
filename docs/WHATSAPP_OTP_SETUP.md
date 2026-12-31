# PrintTogether V1 — WhatsApp Cloud API OTP Setup

## Direct Meta Cloud API Pricing (India, Verified)
- **Authentication (OTP) message rate:** **₹0.115 per delivered OTP** + **18% GST** ≈ **₹0.136 per OTP**
- **BSP / middleware markup:** **₹0** (PrintTogether calls Meta Cloud API directly — no Gupshup/Wati/MSG91 monthly fee)
- **Failed / undelivered messages:** **₹0** (Meta bills only on delivered messages)
- **Free Sandbox Testing:** Meta provides a **free test phone number** and lets you send OTPs to up to **5 verified phone numbers** for **₹0**.

| Monthly OTPs Sent | Meta Cost (₹0.115) | With 18% GST (~₹0.136) |
| --- | --- | --- |
| 100 OTPs | ₹11.50 | ~₹13.57 |
| 500 OTPs | ₹57.50 | ~₹67.85 |
| 1,000 OTPs | ₹115.00 | ~₹135.70 |
| 5,000 OTPs | ₹575.00 | ~₹678.50 |

*(Rates are for Indian `+91` numbers and subject to Meta's official rate-card updates.)*

## Environment Variables (Add to Local `.env` — Never Commit)
```env
APP_SMS_PROVIDER=whatsapp
WHATSAPP_API_VERSION=v21.0
WHATSAPP_PHONE_NUMBER_ID=<your-phone-number-id>
WHATSAPP_ACCESS_TOKEN=<your-meta-access-token>
WHATSAPP_OTP_TEMPLATE=<your-approved-auth-template-name>
WHATSAPP_OTP_TEMPLATE_LANG=en_US
```

## Step-by-Step Meta Setup
1. Open [developers.facebook.com](https://developers.facebook.com) → **Create App** → **Other** → **Business**.
2. Add the **WhatsApp** product to the app.
3. In **WhatsApp → API Setup**, copy your **Phone Number ID** and generate a **Temporary Access Token** (for production, create a permanent System User token with `whatsapp_business_messaging`).
4. Under **Message Templates**, create an **Authentication** template (with **Copy Code** button, e.g. `printtogether_login_otp`, language `en_US`).
5. For free testing, add up to 5 phone numbers under **To → Manage phone number list**.
6. Restart the backend so `WhatsAppCloudOtpSender` activates automatically (`LoggingMockOtpSender` disables cleanly).
