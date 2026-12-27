package com.printtogether.payment;

import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * Constant-time HMAC-SHA256 verifier for Razorpay checkout signatures and webhook payloads.
 */
@Component
public class RazorpaySignatureVerifier {

    private static final String HMAC_SHA256 = "HmacSHA256";

    public boolean verifyCheckoutSignature(
            String razorpayOrderId,
            String razorpayPaymentId,
            String providedSignature,
            String keySecret
    ) {
        if (isBlank(razorpayOrderId) || isBlank(razorpayPaymentId)
                || isBlank(providedSignature) || isBlank(keySecret)) {
            return false;
        }
        String payload = razorpayOrderId + "|" + razorpayPaymentId;
        String expected = computeHmacSha256Hex(payload, keySecret);
        return constantTimeEquals(expected, providedSignature);
    }

    public boolean verifyWebhookSignature(
            String rawPayload,
            String providedSignature,
            String webhookSecret
    ) {
        if (rawPayload == null || isBlank(providedSignature) || isBlank(webhookSecret)) {
            return false;
        }
        String expected = computeHmacSha256Hex(rawPayload, webhookSecret);
        return constantTimeEquals(expected, providedSignature);
    }

    String computeHmacSha256Hex(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_SHA256));
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256 signature.", ex);
        }
    }

    private boolean constantTimeEquals(String expectedHex, String providedHex) {
        return MessageDigest.isEqual(
                expectedHex.toLowerCase().getBytes(StandardCharsets.UTF_8),
                providedHex.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
