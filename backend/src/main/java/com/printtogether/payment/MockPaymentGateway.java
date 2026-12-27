package com.printtogether.payment;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Development/test-only mock payment gateway.
 * Strictly guarded by @Profile({"dev", "test"}) so it can NEVER activate in production.
 */
@Component
@Profile({"dev", "test"})
public class MockPaymentGateway implements PaymentGateway {

    public static final String MOCK_VALID_SIGNATURE = "mock_valid_signature";

    @Override
    public String providerName() {
        return "MOCK";
    }

    @Override
    public PaymentOrderResult createPaymentOrder(String orderCode, BigDecimal amount, String currency) {
        String mockOrderId = "order_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        return new PaymentOrderResult(providerName(), mockOrderId, amount, currency, true);
    }

    @Override
    public boolean verifyPaymentSignature(String providerOrderId, String providerPaymentId, String signature) {
        return providerOrderId != null
                && providerPaymentId != null
                && MOCK_VALID_SIGNATURE.equals(signature);
    }
}
