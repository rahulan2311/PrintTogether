package com.printtogether.service;

import com.printtogether.dto.PriceEstimateResponse;
import com.printtogether.entity.ColorMode;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PrintSides;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.BusinessSettingsRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class PricingServiceTest {

    private final PricingService service = new PricingService(mock(BusinessSettingsRepository.class));

    @Test
    void computesSingleSidedBwAcrossMultiplePdfs() {
        PriceEstimateResponse res = service.calculate(
                List.of(4, 6), ColorMode.BW, PageSelection.ALL, null, 2, PrintSides.SINGLE,
                new BigDecimal("3.00"), new BigDecimal("10.00"), new BigDecimal("10.00")
        );
        assertEquals(2, res.documentCount());
        assertEquals(10, res.totalSourcePages());
        assertEquals(20, res.printedSides());
        assertEquals(20, res.estimatedSheets());
        assertEquals(0, new BigDecimal("60.00").compareTo(res.subtotal()));
        assertEquals(0, new BigDecimal("60.00").compareTo(res.finalTotal()));
        assertTrue(res.meetsMinimum());
    }

    @Test
    void calculatesDoubleSidedSheetsSeparatelyFromBillablePrintedSides() {
        PriceEstimateResponse res = service.calculate(
                List.of(5, 4), ColorMode.COLOR, PageSelection.ALL, null, 2, PrintSides.DOUBLE,
                new BigDecimal("3.00"), new BigDecimal("10.00"), new BigDecimal("10.00")
        );
        // Sides: (5 + 4) * 2 = 18 billable sides
        // Sheets: (ceil(5/2) + ceil(4/2)) * 2 = (3 + 2) * 2 = 10 sheets
        assertEquals(18, res.printedSides());
        assertEquals(10, res.estimatedSheets());
        assertEquals(0, new BigDecimal("180.00").compareTo(res.subtotal()));
        assertEquals(0, new BigDecimal("180.00").compareTo(res.finalTotal()));
    }

    @Test
    void enforcesMinimumOrderThresholdOfTenRupees() {
        PriceEstimateResponse res = service.calculate(
                List.of(2), ColorMode.BW, PageSelection.ALL, null, 1, PrintSides.SINGLE,
                new BigDecimal("3.00"), new BigDecimal("10.00"), new BigDecimal("10.00")
        );
        assertEquals(0, new BigDecimal("6.00").compareTo(res.subtotal()));
        assertEquals(0, new BigDecimal("4.00").compareTo(res.minimumOrderAdjustment()));
        assertEquals(0, new BigDecimal("10.00").compareTo(res.finalTotal()));
        assertFalse(res.meetsMinimum());
    }

    @Test
    void appliesCustomPageRangeUniformlyAndDeduplicatesOverlaps() {
        PriceEstimateResponse res = service.calculate(
                List.of(8, 10), ColorMode.BW, PageSelection.CUSTOM, "1-3, 2, 5", 1, PrintSides.DOUBLE,
                new BigDecimal("3.00"), new BigDecimal("10.00"), new BigDecimal("10.00")
        );
        assertEquals(8, res.selectedPagesTotal());
        assertEquals(8, res.printedSides());
        assertEquals(4, res.estimatedSheets());
        assertEquals(0, new BigDecimal("24.00").compareTo(res.subtotal()));
    }

    @Test
    void rejectsCustomPageRangeExceedingShortestPdf() {
        assertThrows(ApiException.class, () -> service.calculate(
                List.of(3, 10), ColorMode.BW, PageSelection.CUSTOM, "1-5", 1, PrintSides.SINGLE,
                new BigDecimal("3.00"), new BigDecimal("10.00"), new BigDecimal("10.00")
        ));
    }

    @Test
    void rejectsInvalidRangeTokens() {
        assertThrows(ApiException.class, () -> service.parsePageRangeCount("5-2", 10));
        assertThrows(ApiException.class, () -> service.parsePageRangeCount("abc", 10));
        assertThrows(ApiException.class, () -> service.parsePageRangeCount("   ", 10));
    }
}
