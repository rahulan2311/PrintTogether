package com.printtogether.config;

import com.printtogether.otp.LoggingMockOtpSender;
import com.printtogether.otp.OtpSender;
import com.printtogether.payment.MockPaymentGateway;
import com.printtogether.payment.PaymentGateway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Wave 4 Stages C, D, E: Production startup safety validator.
 * Fails fast if mock OTP or mock payment gateways are somehow active in prod,
 * or if CORS allowed origins are missing or contain a wildcard.
 */
@Component
@Profile("prod")
public class StartupValidationConfig implements ApplicationRunner {

    private final Optional<OtpSender> otpSender;
    private final Optional<PaymentGateway> paymentGateway;
    private final String corsAllowedOrigins;

    public StartupValidationConfig(
            Optional<OtpSender> otpSender,
            Optional<PaymentGateway> paymentGateway,
            @Value("${app.cors.allowed-origins:}") String corsAllowedOrigins
    ) {
        this.otpSender = otpSender;
        this.paymentGateway = paymentGateway;
        this.corsAllowedOrigins = corsAllowedOrigins;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (otpSender.isPresent() && otpSender.get() instanceof LoggingMockOtpSender) {
            throw new IllegalStateException("Production profile MUST NOT use LoggingMockOtpSender.");
        }
        if (paymentGateway.isPresent() && paymentGateway.get() instanceof MockPaymentGateway) {
            throw new IllegalStateException("Production profile MUST NOT use MockPaymentGateway.");
        }
        if (corsAllowedOrigins == null || corsAllowedOrigins.isBlank()) {
            throw new IllegalStateException("CORS_ALLOWED_ORIGINS must be configured explicitly in production.");
        }
        if (corsAllowedOrigins.contains("*")) {
            throw new IllegalStateException("CORS_ALLOWED_ORIGINS must not contain wildcard '*' in production.");
        }
    }
}
