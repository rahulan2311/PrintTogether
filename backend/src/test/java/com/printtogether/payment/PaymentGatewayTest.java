package com.printtogether.payment;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PaymentGatewayTest {

    @Test
    void mockPaymentGatewayCreatesOrderAndVerifiesMockSignature() {
        MockPaymentGateway gateway = new MockPaymentGateway();
        PaymentOrderResult result = gateway.createPaymentOrder("PT-2026-1001", new BigDecimal("42.00"), "INR");

        assertEquals("MOCK", result.provider());
        assertTrue(result.mock());
        assertTrue(result.providerOrderId().startsWith("order_mock_"));
        assertTrue(gateway.verifyPaymentSignature(
                result.providerOrderId(),
                "pay_mock_123",
                MockPaymentGateway.MOCK_VALID_SIGNATURE
        ));
        assertFalse(gateway.verifyPaymentSignature(
                result.providerOrderId(),
                "pay_mock_123",
                "invalid_signature"
        ));
    }

    @Test
    void razorpayVerifierValidatesCheckoutAndWebhookHmacSignatures() {
        RazorpaySignatureVerifier verifier = new RazorpaySignatureVerifier();
        String secret = "test_hmac_secret";

        String checkoutSig = verifier.computeHmacSha256Hex("order_123|pay_456", secret);
        assertTrue(verifier.verifyCheckoutSignature("order_123", "pay_456", checkoutSig, secret));
        assertFalse(verifier.verifyCheckoutSignature("order_123", "pay_999", checkoutSig, secret));
        assertFalse(verifier.verifyCheckoutSignature("order_123", "pay_456", "bad_sig", secret));

        String rawWebhook = "{\"event\":\"payment.captured\"}";
        String webhookSig = verifier.computeHmacSha256Hex(rawWebhook, secret);
        assertTrue(verifier.verifyWebhookSignature(rawWebhook, webhookSig, secret));
        assertFalse(verifier.verifyWebhookSignature("{\"event\":\"tampered\"}", webhookSig, secret));
    }
}
