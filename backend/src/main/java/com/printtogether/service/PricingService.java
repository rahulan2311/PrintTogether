package com.printtogether.service;

import com.printtogether.dto.PriceEstimateRequest;
import com.printtogether.dto.PriceEstimateResponse;
import com.printtogether.entity.BusinessSettings;
import com.printtogether.entity.ColorMode;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PrintSides;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.BusinessSettingsRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Workstream D: Pure server-side pricing calculation engine.
 * Rules:
 * - B&W: ₹3.00 per printed side (configurable via BusinessSettings)
 * - Colour: ₹10.00 per printed side (configurable via BusinessSettings)
 * - Minimum order: ₹10.00
 * - Duplex reduces estimated physical paper sheets, NEVER chargeable printed sides.
 * - One common order-level configuration applies uniformly to every PDF in the order.
 */
@Service
public class PricingService {

    public static final BigDecimal DEFAULT_BW_RATE = new BigDecimal("3.00");
    public static final BigDecimal DEFAULT_COLOR_RATE = new BigDecimal("10.00");
    public static final BigDecimal DEFAULT_MIN_ORDER = new BigDecimal("10.00");

    private static final Pattern SINGLE_PAGE = Pattern.compile("^(\\d+)$");
    private static final Pattern PAGE_RANGE = Pattern.compile("^(\\d+)\\s*-\\s*(\\d+)$");

    private final BusinessSettingsRepository settingsRepository;

    public PricingService(BusinessSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    public PriceEstimateResponse estimate(PriceEstimateRequest request) {
        BusinessSettings settings = settingsRepository.findById(BusinessSettings.SINGLETON_ID).orElse(null);
        BigDecimal bwRate = settings != null ? settings.getBwRatePerSide() : DEFAULT_BW_RATE;
        BigDecimal colorRate = settings != null ? settings.getColorRatePerSide() : DEFAULT_COLOR_RATE;
        BigDecimal minOrder = settings != null ? settings.getMinimumOrderAmount() : DEFAULT_MIN_ORDER;

        return calculate(
                request.pageCounts(),
                request.colorMode(),
                request.pageSelection(),
                request.customPageRange(),
                request.copies(),
                request.printSides(),
                bwRate,
                colorRate,
                minOrder
        );
    }

    public PriceEstimateResponse calculate(
            List<Integer> pageCounts,
            ColorMode colorMode,
            PageSelection pageSelection,
            String customPageRange,
            int copies,
            PrintSides printSides,
            BigDecimal bwRate,
            BigDecimal colorRate,
            BigDecimal minOrderAmount
    ) {
        if (pageCounts == null || pageCounts.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "At least one PDF page count is required.");
        }
        if (copies < 1 || copies > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Copies must be between 1 and 100.");
        }

        int documentCount = pageCounts.size();
        int totalSourcePages = 0;
        int selectedPagesTotal = 0;
        int estimatedSheetsPerCopy = 0;

        for (Integer pageCount : pageCounts) {
            if (pageCount == null || pageCount < 1) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Each PDF must have at least 1 page.");
            }
            totalSourcePages += pageCount;

            int selectedForDoc;
            if (pageSelection == PageSelection.ALL) {
                selectedForDoc = pageCount;
            } else {
                selectedForDoc = parsePageRangeCount(customPageRange, pageCount);
            }

            selectedPagesTotal += selectedForDoc;
            // Duplex halves physical paper sheets per PDF copy, rounded up.
            estimatedSheetsPerCopy += (printSides == PrintSides.DOUBLE)
                    ? (selectedForDoc + 1) / 2
                    : selectedForDoc;
        }

        int printedSides = selectedPagesTotal * copies;
        int estimatedSheets = estimatedSheetsPerCopy * copies;

        BigDecimal ratePerSide = (colorMode == ColorMode.COLOR ? colorRate : bwRate)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal subtotal = ratePerSide.multiply(BigDecimal.valueOf(printedSides))
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal minOrder = minOrderAmount.setScale(2, RoundingMode.HALF_UP);

        boolean meetsMinimum = subtotal.compareTo(minOrder) >= 0;
        BigDecimal minAdjustment = (!meetsMinimum && subtotal.signum() > 0)
                ? minOrder.subtract(subtotal).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal finalTotal = subtotal.signum() > 0
                ? subtotal.max(minOrder).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        return new PriceEstimateResponse(
                documentCount,
                totalSourcePages,
                selectedPagesTotal,
                copies,
                colorMode,
                printSides,
                ratePerSide,
                printedSides,
                estimatedSheets,
                subtotal,
                minOrder,
                minAdjustment,
                meetsMinimum,
                finalTotal
        );
    }

    /**
     * Parses a custom page range like "1-3, 5, 8-10" against maxPages.
     * Deduplicates overlapping pages and rejects invalid/out-of-range tokens.
     */
    public int parsePageRangeCount(String rangeInput, int maxPages) {
        if (rangeInput == null || rangeInput.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a page range such as 1-3, 5.");
        }
        if (maxPages <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No pages available to select.");
        }

        Set<Integer> selected = new HashSet<>();
        String[] parts = rangeInput.trim().split(",");

        for (String rawPart : parts) {
            String part = rawPart.trim();
            if (part.isEmpty()) continue;

            Matcher singleMatcher = SINGLE_PAGE.matcher(part);
            Matcher rangeMatcher = PAGE_RANGE.matcher(part);

            if (singleMatcher.matches()) {
                int page = Integer.parseInt(singleMatcher.group(1));
                if (page < 1 || page > maxPages) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            "Page " + page + " is out of range (1-" + maxPages + ")."
                    );
                }
                selected.add(page);
            } else if (rangeMatcher.matches()) {
                int start = Integer.parseInt(rangeMatcher.group(1));
                int end = Integer.parseInt(rangeMatcher.group(2));
                if (start < 1 || end < 1 || start > end) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            "Invalid range \"" + part + "\". Use ascending numbers like 1-4."
                    );
                }
                if (end > maxPages) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            "Range \"" + part + "\" exceeds available pages (1-" + maxPages + ")."
                    );
                }
                for (int p = start; p <= end; p++) {
                    selected.add(p);
                }
            } else {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid token \"" + part + "\". Use numbers, commas, and hyphens only."
                );
            }
        }

        if (selected.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a page range such as 1-3, 5.");
        }
        return selected.size();
    }
}
