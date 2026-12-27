package com.printtogether.otp;

import com.printtogether.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Wave 4 Stage D: Provider-independent HTTP SMS OTP sender for India DLT-compliant gateways.
 * Activated ONLY when app.sms.provider=http in non-dev/test profiles (or explicit prod config).
 * NEVER logs the OTP code or API key.
 */
@Component
@Profile("!test")
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "http")
public class HttpSmsOtpSender implements OtpSender {

    private static final Logger log = LoggerFactory.getLogger(HttpSmsOtpSender.class);

    private final HttpClient httpClient;
    private final String endpointUrl;
    private final String apiKey;
    private final String senderId;
    private final String dltEntityId;
    private final String dltTemplateId;
    private final int maxRetries;

    public HttpSmsOtpSender(
            @Value("${app.sms.http.endpoint-url:}") String endpointUrl,
            @Value("${app.sms.http.api-key:}") String apiKey,
            @Value("${app.sms.http.sender-id:}") String senderId,
            @Value("${app.sms.dlt.entity-id:}") String dltEntityId,
            @Value("${app.sms.dlt.template-id:}") String dltTemplateId,
            @Value("${app.sms.http.timeout-seconds:8}") int timeoutSeconds,
            @Value("${app.sms.http.max-retries:2}") int maxRetries
    ) {
        this.endpointUrl = endpointUrl;
        this.apiKey = apiKey;
        this.senderId = senderId;
        this.dltEntityId = dltEntityId;
        this.dltTemplateId = dltTemplateId;
        this.maxRetries = Math.max(1, Math.min(3, maxRetries));
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(Math.max(2, timeoutSeconds)))
                .build();
    }

    @Override
    public void sendOtp(String normalizedMobile, String otpCode) {
        if (endpointUrl.isBlank() || apiKey.isBlank() || senderId.isBlank()
                || dltEntityId.isBlank() || dltTemplateId.isBlank()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "SMS provider and India DLT identifiers are not fully configured."
            );
        }

        String message = "Your PrintTogether login OTP is " + otpCode + ". Valid for 5 minutes. Do not share.";
        String payload = "to=" + enc(normalizedMobile)
                + "&sender=" + enc(senderId)
                + "&entity_id=" + enc(dltEntityId)
                + "&template_id=" + enc(dltTemplateId)
                + "&message=" + enc(message);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpointUrl))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() >= 200 && response.statusCode() < 300) {
                    log.info("SMS OTP dispatched via configured HTTP provider (attempt={})", attempt);
                    return;
                }
                log.warn("SMS provider returned HTTP {} on attempt {}", response.statusCode(), attempt);
            } catch (IOException | InterruptedException ex) {
                if (ex instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                log.warn("SMS provider request failed on attempt {}", attempt);
            }
        }
        throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not deliver OTP SMS right now. Please try again.");
    }

    private String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
