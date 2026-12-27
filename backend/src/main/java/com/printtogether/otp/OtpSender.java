package com.printtogether.otp;

/**
 * Replaceable SMS OTP provider interface (Workstream A).
 * Dev/test uses LoggingMockOtpSender; prod will plug in a DLT-registered Indian SMS provider.
 */
public interface OtpSender {
    void sendOtp(String normalizedMobile, String otpCode);
}
