package com.printtogether.dto;

import java.math.BigDecimal;

/**
 * Public-safe business info returned to unauthenticated visitors.
 * Private residential pickup address and gate instructions are intentionally excluded.
 */
public record PublicBusinessInfoResponse(
        String businessName,
        String publicPickupArea,
        String businessHours,
        BigDecimal bwRatePerSide,
        BigDecimal colorRatePerSide,
        BigDecimal minimumOrderAmount,
        boolean acceptingOrders
) {
}
