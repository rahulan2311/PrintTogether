package com.printtogether.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record OperatorCustomerSummaryDto(
        Long id,
        String fullName,
        String mobile,
        String email,
        long totalOrders,
        BigDecimal totalVerifiedSpent,
        Instant createdAt
) {
}
