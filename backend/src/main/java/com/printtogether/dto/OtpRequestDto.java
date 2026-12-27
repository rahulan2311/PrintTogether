package com.printtogether.dto;

import jakarta.validation.constraints.NotBlank;

public record OtpRequestDto(
        @NotBlank(message = "Mobile number is required.")
        String mobile
) {
}
