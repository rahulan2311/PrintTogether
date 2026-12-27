package com.printtogether.dto;

import java.math.BigDecimal;

public record OperatorDashboardResponse(
        long todaysOrders,
        long awaitingProcessing,
        long processing,
        long readyForPickup,
        BigDecimal todaysVerifiedRevenue,
        long totalCustomers
) {
}
