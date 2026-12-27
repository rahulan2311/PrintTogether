package com.printtogether.dto;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PrintSides;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Common order-level printing preferences only.
 * Prices and statuses are NEVER accepted from the client.
 */
public record CreateOrderRequest(
        @NotNull(message = "Color mode is required.")
        ColorMode colorMode,

        @NotNull(message = "Page selection is required.")
        PageSelection pageSelection,

        @Size(max = 100, message = "Custom page range is too long.")
        String customPageRange,

        @Min(value = 1, message = "Copies must be at least 1.")
        @Max(value = 100, message = "Copies cannot exceed 100.")
        int copies,

        @NotNull(message = "Print sides option is required.")
        PrintSides printSides
) {
}
