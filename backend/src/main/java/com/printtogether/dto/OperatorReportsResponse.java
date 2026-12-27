package com.printtogether.dto;

import java.math.BigDecimal;

public record OperatorReportsResponse(
        BigDecimal dailyVerifiedRevenue,
        BigDecimal weeklyVerifiedRevenue,
        BigDecimal monthlyVerifiedRevenue,
        long totalOrders,
        long paidOrders,
        long bwOrders,
        long colorOrders,
        BigDecimal averageOrderValue
) {
}
