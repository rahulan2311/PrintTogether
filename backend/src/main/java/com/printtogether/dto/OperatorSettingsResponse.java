package com.printtogether.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record OperatorSettingsResponse(
        String businessName,
        String publicPickupArea,
        String privatePickupAddress,
        String privatePickupInstructions,
        String businessHours,
        String supportPhone,
        String whatsappNumber,
        BigDecimal bwRatePerSide,
        BigDecimal colorRatePerSide,
        BigDecimal minimumOrderAmount,
        boolean acceptingOrders,
        Instant updatedAt
) {
}
