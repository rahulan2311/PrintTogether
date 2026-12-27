package com.printtogether.dto;

import jakarta.validation.constraints.NotBlank;

public record OperatorLoginRequest(
        @NotBlank(message = "Username or mobile number is required.")
        String identifier,

        @NotBlank(message = "Password is required.")
        String password
) {
}
