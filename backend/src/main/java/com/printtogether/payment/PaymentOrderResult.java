package com.printtogether.payment;

import java.math.BigDecimal;

public record PaymentOrderResult(
        String provider,
        String providerOrderId,
        BigDecimal amount,
        String currency,
        boolean mock
) {
}
