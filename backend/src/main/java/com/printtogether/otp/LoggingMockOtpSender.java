package com.printtogether.otp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Development/test-only mock OTP sender.
 * Strictly guarded by @Profile({"dev", "test"}) so OTP codes are NEVER logged in production.
 * Disabled cleanly when app.sms.provider is set to whatsapp or http.
 */
@Component
@Profile({"dev", "test"})
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "mock", matchIfMissing = true)
public class LoggingMockOtpSender implements OtpSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingMockOtpSender.class);

    @Override
    public void sendOtp(String normalizedMobile, String otpCode) {
        log.info("[DEV MOCK OTP] mobile={} code={}", normalizedMobile, otpCode);
    }
}
