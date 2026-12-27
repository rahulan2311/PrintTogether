package com.printtogether.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.printtogether.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

/**
 * Wave 4 Stage E: Razorpay REST API adapter using Java 21 HttpClient.
 * Activated ONLY when app.razorpay.enabled=true (kept false by default until KYC/approval).
 * Never exposes keySecret to the frontend or logs.
 */
@Component
@Profile("!test")
@ConditionalOnProperty(name = "app.razorpay.enabled", havingValue = "true")
public class RazorpayPaymentGateway implements PaymentGateway {

    private static final Logger log = LoggerFactory.getLogger(RazorpayPaymentGateway.class);
    private static final String ORDERS_API = "https://api.razorpay.com/v1/orders";

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final RazorpaySignatureVerifier signatureVerifier;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public RazorpayPaymentGateway(
            @Value("${app.razorpay.key-id:}") String keyId,
            @Value("${app.razorpay.key-secret:}") String keySecret,
            @Value("${app.razorpay.webhook-secret:}") String webhookSecret,
            RazorpaySignatureVerifier signatureVerifier,
            ObjectMapper objectMapper
    ) {
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
        this.signatureVerifier = signatureVerifier;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Override
    public String providerName() {
        return "RAZORPAY";
    }

    @Override
    public PaymentOrderResult createPaymentOrder(String orderCode, BigDecimal amount, String currency) {
        if (keyId.isBlank() || keySecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay credentials are not configured.");
        }
        String safeCurrency = (currency == null || currency.isBlank()) ? "INR" : currency.trim().toUpperCase();
        BigDecimal normalizedAmount = amount.setScale(2, RoundingMode.HALF_UP);
        long amountPaise = normalizedAmount.multiply(BigDecimal.valueOf(100)).longValueExact();
        if (amountPaise <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment amount must be positive.");
        }

        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "amount", amountPaise,
                    "currency", safeCurrency,
                    "receipt", orderCode,
                    "notes", Map.of("orderCode", orderCode)
            ));
            String auth = Base64.getEncoder().encodeToString(
                    (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(ORDERS_API))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                log.warn("Razorpay createPaymentOrder returned HTTP {} for receipt={}", resp.statusCode(), orderCode);
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Failed to initiate payment order with Razorpay.");
            }
            JsonNode node = objectMapper.readTree(resp.body());
            String providerOrderId = node.path("id").asText("");
            if (providerOrderId.isBlank()) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Razorpay returned an invalid order response.");
            }
            return new PaymentOrderResult(providerName(), providerOrderId, normalizedAmount, safeCurrency, false);
        } catch (IOException | InterruptedException ex) {
            if (ex instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.warn("Razorpay createPaymentOrder transport error for receipt={}", orderCode);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Payment gateway is temporarily unreachable.");
        }
    }

    @Override
    public boolean verifyPaymentSignature(String providerOrderId, String providerPaymentId, String signature) {
        return signatureVerifier.verifyCheckoutSignature(providerOrderId, providerPaymentId, signature, keySecret);
    }

    public boolean verifyWebhookSignature(String rawBody, String signatureHeader) {
        return signatureVerifier.verifyWebhookSignature(rawBody, signatureHeader, webhookSecret);
    }
}
