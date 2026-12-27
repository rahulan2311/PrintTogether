package com.printtogether.dto;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.PrintSides;

import java.math.BigDecimal;

public record PriceEstimateResponse(
        int documentCount,
        int totalSourcePages,
        int selectedPagesTotal,
        int copies,
        ColorMode colorMode,
        PrintSides printSides,
        BigDecimal ratePerSide,
        int printedSides,
        int estimatedSheets,
        BigDecimal subtotal,
        BigDecimal minimumOrderAmount,
        BigDecimal minimumOrderAdjustment,
        boolean meetsMinimum,
        BigDecimal finalTotal
) {
}
