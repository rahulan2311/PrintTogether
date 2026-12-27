package com.printtogether.dto;

import java.math.BigDecimal;

public record CreatePaymentResponse(
        String orderCode,
        String provider,
        String providerOrderId,
        BigDecimal amount,
        String currency,
        boolean mock
) {
}
