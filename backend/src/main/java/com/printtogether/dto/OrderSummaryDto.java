package com.printtogether.dto;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintSides;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderSummaryDto(
        String orderCode,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        ColorMode colorMode,
        PageSelection pageSelection,
        int copies,
        PrintSides printSides,
        int documentCount,
        int printedSides,
        int estimatedSheets,
        BigDecimal finalTotal,
        Instant createdAt
) {
}
