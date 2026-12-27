package com.printtogether.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OperatorCustomerDetailResponse(
        Long id,
        String fullName,
        String mobile,
        String email,
        long totalOrders,
        BigDecimal totalVerifiedSpent,
        Instant createdAt,
        List<OrderSummaryDto> orders
) {
}
