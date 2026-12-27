package com.printtogether.config;

import com.printtogether.payment.PaymentGateway;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Wave 4 Stage H: Safe Actuator health indicator for payment gateway readiness.
 * Never exposes keys or secrets.
 */
@Component("paymentGateway")
public class PaymentReadinessHealthIndicator implements HealthIndicator {

    private final Optional<PaymentGateway> paymentGateway;

    public PaymentReadinessHealthIndicator(Optional<PaymentGateway> paymentGateway) {
        this.paymentGateway = paymentGateway;
    }

    @Override
    public Health health() {
        if (paymentGateway.isEmpty()) {
            return Health.down().withDetail("configured", false).build();
        }
        return Health.up()
                .withDetail("configured", true)
                .withDetail("provider", paymentGateway.get().providerName())
                .build();
    }
}
