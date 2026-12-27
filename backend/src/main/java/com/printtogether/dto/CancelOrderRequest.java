package com.printtogether.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelOrderRequest(
        @NotBlank(message = "Cancellation reason is required.")
        @Size(min = 5, max = 500, message = "Cancellation reason must be between 5 and 500 characters.")
        String reason
) {
}
