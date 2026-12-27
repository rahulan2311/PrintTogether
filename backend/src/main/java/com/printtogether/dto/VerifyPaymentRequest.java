package com.printtogether.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifyPaymentRequest(
        @NotBlank(message = "Provider order ID is required.")
        String providerOrderId,

        @NotBlank(message = "Provider payment ID is required.")
        String providerPaymentId,

        @NotBlank(message = "Payment signature is required.")
        String signature,

        String paymentMethod
) {
}
