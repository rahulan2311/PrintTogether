package com.printtogether.otp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.printtogether.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WhatsAppCloudOtpSenderTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void formatsIndianMobileToMetaDigits() {
        WhatsAppCloudOtpSender sender = new WhatsAppCloudOtpSender(
                objectMapper, "v21.0", "12345", "token", "pt_otp", "en_US", 5, 1
        );
        assertEquals("919876543210", sender.formatRecipient("+919876543210"));
        assertEquals("919876543210", sender.formatRecipient("9876543210"));
    }

    @Test
    void buildsValidMetaAuthenticationTemplatePayload() {
        WhatsAppCloudOtpSender sender = new WhatsAppCloudOtpSender(
                objectMapper, "v21.0", "12345", "token", "pt_login_otp", "en_US", 5, 1
        );
        Map<String, Object> payload = sender.buildTemplatePayload("919876543210", "482910");
        assertEquals("whatsapp", payload.get("messaging_product"));
        assertEquals("919876543210", payload.get("to"));
        assertEquals("template", payload.get("type"));

        @SuppressWarnings("unchecked")
        Map<String, Object> template = (Map<String, Object>) payload.get("template");
        assertEquals("pt_login_otp", template.get("name"));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> components = (List<Map<String, Object>>) template.get("components");
        assertEquals(2, components.size());
        assertEquals("body", components.get(0).get("type"));
        assertEquals("button", components.get(1).get("type"));
        assertTrue(payload.toString().contains("482910"));
    }

    @Test
    void failsWithServiceUnavailableWhenCredentialsMissing() {
        WhatsAppCloudOtpSender sender = new WhatsAppCloudOtpSender(
                objectMapper, "v21.0", "", "", "", "en_US", 5, 1
        );
        ApiException ex = assertThrows(ApiException.class, () -> sender.sendOtp("+919876543210", "123456"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
    }
}
