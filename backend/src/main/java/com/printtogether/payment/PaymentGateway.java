package com.printtogether.payment;

import java.math.BigDecimal;

/**
 * Payment gateway abstraction (Workstream F).
 * Dev/test uses MockPaymentGateway; live mode uses Razorpay adapter after KYC.
 */
public interface PaymentGateway {
    String providerName();

    PaymentOrderResult createPaymentOrder(String orderCode, BigDecimal amount, String currency);

    boolean verifyPaymentSignature(String providerOrderId, String providerPaymentId, String signature);
}
