package com.printtogether.dto;

import com.printtogether.entity.OrderStatus;

import java.time.Instant;

public record OrderStatusHistoryDto(
        OrderStatus fromStatus,
        OrderStatus toStatus,
        String note,
        String actorRole,
        Instant createdAt
) {
}
