package com.printtogether.otp;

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
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Official Meta WhatsApp Cloud API OTP sender (direct API — zero BSP markup).
 * Activated ONLY when app.sms.provider=whatsapp.
 * Sends an approved Meta Authentication template with Copy Code button.
 * NEVER logs the OTP code or access token.
 */
@Component
@Profile("!test")
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "whatsapp")
public class WhatsAppCloudOtpSender implements OtpSender {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppCloudOtpSender.class);

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final String apiVersion;
    private final String phoneNumberId;
    private final String accessToken;
    private final String templateName;
    private final String templateLanguage;
    private final int maxRetries;

    public WhatsAppCloudOtpSender(
            ObjectMapper objectMapper,
            @Value("${app.whatsapp.api-version:v21.0}") String apiVersion,
            @Value("${app.whatsapp.phone-number-id:}") String phoneNumberId,
            @Value("${app.whatsapp.access-token:}") String accessToken,
            @Value("${app.whatsapp.otp-template:}") String templateName,
            @Value("${app.whatsapp.otp-template-lang:en_US}") String templateLanguage,
            @Value("${app.whatsapp.timeout-seconds:10}") int timeoutSeconds,
            @Value("${app.whatsapp.max-retries:2}") int maxRetries
    ) {
        this.objectMapper = objectMapper;
        this.apiVersion = (apiVersion == null || apiVersion.isBlank()) ? "v21.0" : apiVersion.trim();
        this.phoneNumberId = phoneNumberId == null ? "" : phoneNumberId.trim();
        this.accessToken = accessToken == null ? "" : accessToken.trim();
        this.templateName = templateName == null ? "" : templateName.trim();
        this.templateLanguage = (templateLanguage == null || templateLanguage.isBlank()) ? "en_US" : templateLanguage.trim();
        this.maxRetries = Math.max(1, Math.min(3, maxRetries));
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(Math.max(2, timeoutSeconds)))
                .build();
    }

    @Override
    public void sendOtp(String normalizedMobile, String otpCode) {
        if (phoneNumberId.isBlank() || accessToken.isBlank() || templateName.isBlank()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "WhatsApp Cloud API credentials or OTP template are not configured."
            );
        }

        String recipientDigits = formatRecipient(normalizedMobile);
        String url = "https://graph.facebook.com/" + apiVersion + "/" + phoneNumberId + "/messages";

        String payload;
        try {
            payload = objectMapper.writeValueAsString(buildTemplatePayload(recipientDigits, otpCode));
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to prepare WhatsApp OTP request.");
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(12))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() >= 200 && response.statusCode() < 300) {
                    log.info("WhatsApp OTP dispatched via Meta Cloud API (attempt={})", attempt);
                    return;
                }
                log.warn("WhatsApp Cloud API returned HTTP {} on attempt {}", response.statusCode(), attempt);
                if (response.statusCode() >= 400 && response.statusCode() < 500) {
                    // Client/config/template error — retrying immediately will not help
                    break;
                }
            } catch (IOException | InterruptedException ex) {
                if (ex instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                log.warn("WhatsApp Cloud API transport error on attempt {}", attempt);
            }
        }

        throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "Could not deliver WhatsApp OTP right now. Please try again."
        );
    }

    String formatRecipient(String normalizedMobile) {
        if (normalizedMobile == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mobile number is required.");
        }
        String digits = normalizedMobile.replaceAll("\\D", "");
        if (digits.length() == 10) {
            return "91" + digits;
        }
        return digits;
    }

    Map<String, Object> buildTemplatePayload(String recipientDigits, String otpCode) {
        return Map.of(
                "messaging_product", "whatsapp",
                "to", recipientDigits,
                "type", "template",
                "template", Map.of(
                        "name", templateName,
                        "language", Map.of("code", templateLanguage),
                        "components", List.of(
                                Map.of(
                                        "type", "body",
                                        "parameters", List.of(Map.of("type", "text", "text", otpCode))
                                ),
                                Map.of(
                                        "type", "button",
                                        "sub_type", "url",
                                        "index", "0",
                                        "parameters", List.of(Map.of("type", "text", "text", otpCode))
                                )
                        )
                )
        );
    }
}
