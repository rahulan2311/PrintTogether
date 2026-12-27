package com.printtogether.dto;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintSides;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Customer-facing order detail response.
 * privatePickupAddress and privatePickupInstructions are NULL unless the server-side
 * privacy guard PrintOrder.canRevealPickupDetails() returns true.
 */
public record OrderDetailResponse(
        String orderCode,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        ColorMode colorMode,
        PageSelection pageSelection,
        String customPageRange,
        int copies,
        PrintSides printSides,
        int documentCount,
        int totalSourcePages,
        int selectedPagesTotal,
        int printedSides,
        int estimatedSheets,
        BigDecimal ratePerSide,
        BigDecimal subtotal,
        BigDecimal minimumOrderAdjustment,
        BigDecimal finalTotal,
        String cancelReason,
        String publicPickupArea,
        String privatePickupAddress,
        String privatePickupInstructions,
        String businessHours,
        Instant createdAt,
        Instant updatedAt,
        List<OrderDocumentDto> documents,
        List<OrderStatusHistoryDto> statusHistory
) {
}
