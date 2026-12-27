package com.printtogether.dto;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PrintSides;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record PriceEstimateRequest(
        @NotEmpty(message = "At least one document page count is required.")
        List<@NotNull @Min(1) @Max(2000) Integer> pageCounts,

        @NotNull(message = "Color mode is required.")
        ColorMode colorMode,

        @NotNull(message = "Page selection is required.")
        PageSelection pageSelection,

        String customPageRange,

        @Min(value = 1, message = "Copies must be at least 1.")
        @Max(value = 100, message = "Copies cannot exceed 100.")
        int copies,

        @NotNull(message = "Print sides option is required.")
        PrintSides printSides
) {
}
