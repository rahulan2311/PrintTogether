package com.printtogether.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record UpdateBusinessSettingsRequest(
        @NotBlank @Size(max = 200)
        String publicPickupArea,

        @NotBlank @Size(max = 1000)
        String privatePickupAddress,

        @NotBlank @Size(max = 2000)
        String privatePickupInstructions,

        @NotBlank @Size(max = 120)
        String businessHours,

        @Size(max = 30)
        String supportPhone,

        @Size(max = 30)
        String whatsappNumber,

        @NotNull @DecimalMin(value = "0.50", message = "B&W rate must be at least ₹0.50.")
        BigDecimal bwRatePerSide,

        @NotNull @DecimalMin(value = "0.50", message = "Colour rate must be at least ₹0.50.")
        BigDecimal colorRatePerSide,

        @NotNull @DecimalMin(value = "1.00", message = "Minimum order must be at least ₹1.00.")
        BigDecimal minimumOrderAmount,

        @NotNull
        Boolean acceptingOrders
) {
}
