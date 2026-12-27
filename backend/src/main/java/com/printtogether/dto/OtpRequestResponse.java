package com.printtogether.dto;

public record OtpRequestResponse(
        String mobile,
        int expiresInSeconds,
        int resendAfterSeconds,
        String message
) {
}
