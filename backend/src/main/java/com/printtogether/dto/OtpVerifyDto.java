package com.printtogether.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record OtpVerifyDto(
        @NotBlank(message = "Mobile number is required.")
        String mobile,

        @NotBlank(message = "OTP code is required.")
        @Pattern(regexp = "\\d{6}", message = "OTP must be a 6-digit number.")
        String otp
) {
}
