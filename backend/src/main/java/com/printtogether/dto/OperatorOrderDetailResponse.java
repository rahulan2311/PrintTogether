package com.printtogether.dto;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintSides;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OperatorOrderDetailResponse(
        String orderCode,
        Long customerId,
        String customerName,
        String customerMobile,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        String paymentProvider,
        String paymentMethod,
        String providerPaymentId,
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
        Instant createdAt,
        Instant updatedAt,
        List<OrderDocumentDto> documents,
        List<OrderStatusHistoryDto> statusHistory
) {
}
