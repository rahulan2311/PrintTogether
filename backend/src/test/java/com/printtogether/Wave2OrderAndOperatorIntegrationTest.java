package com.printtogether;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.otp.OtpSender;
import com.printtogether.payment.MockPaymentGateway;
import com.printtogether.payment.RazorpaySignatureVerifier;
import com.printtogether.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicReference;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.razorpay.webhook-secret=test_webhook_secret_wave2",
        "app.storage.local-dir=${java.io.tmpdir}/printtogether-wave2-test-uploads"
})
@Transactional
class Wave2OrderAndOperatorIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private RazorpaySignatureVerifier signatureVerifier;
    @MockitoBean private OtpSender otpSender;

    private byte[] createPdf(int pages) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (int i = 0; i < pages; i++) {
                doc.addPage(new PDPage());
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private Cookie fetchCsrf() throws Exception {
        MvcResult res = mockMvc.perform(get("/api/csrf"))
                .andExpect(status().isNoContent())
                .andReturn();
        Cookie xsrf = res.getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(xsrf);
        return xsrf;
    }

    private MockHttpSession loginCustomer(String mobile, Cookie xsrf) throws Exception {
        AtomicReference<String> code = new AtomicReference<>();
        doAnswer(inv -> {
            code.set(inv.getArgument(1));
            return null;
        }).when(otpSender).sendOtp(anyString(), anyString());

        mockMvc.perform(post("/api/auth/otp/request")
                        .cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"" + mobile + "\"}"))
                .andExpect(status().isOk());

        MvcResult verify = mockMvc.perform(post("/api/auth/otp/verify")
                        .cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"" + mobile + "\",\"otp\":\"" + code.get() + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) verify.getRequest().getSession(false);
    }

    private MockHttpSession loginOperator(String mobile, String password, Cookie xsrf) throws Exception {
        User op = new User();
        op.setRole(UserRole.OPERATOR);
        op.setFullName("Mother Operator");
        op.setMobile("+91" + mobile);
        op.setPasswordHash(passwordEncoder.encode(password));
        op.setActive(true);
        userRepository.save(op);

        MvcResult login = mockMvc.perform(post("/api/operator/auth/login")
                        .cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"" + mobile + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) login.getRequest().getSession(false);
    }

    @Test
    void fullEndToEndOrderUploadPaymentPrivacyAndOperatorLifecycle() throws Exception {
        Cookie xsrf = fetchCsrf();
        MockHttpSession cust1 = loginCustomer("9845012345", xsrf);
        MockHttpSession cust2 = loginCustomer("9845098765", xsrf);
        MockHttpSession operator = loginOperator("9876500111", "OpPass!Wave2", xsrf);

        // 1. Create order (common order-level BW, DOUBLE-sided, 1 copy)
        MvcResult createRes = mockMvc.perform(post("/api/orders")
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"colorMode\":\"BW\",\"pageSelection\":\"ALL\",\"copies\":1,\"printSides\":\"DOUBLE\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderStatus").value("AWAITING_PAYMENT"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.privatePickupAddress").value(nullValue()))
                .andExpect(jsonPath("$.privatePickupInstructions").value(nullValue()))
                .andReturn();

        String orderCode = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("orderCode").asText();

        // 2. Reject invalid PDF upload
        MockMultipartFile badPdf = new MockMultipartFile("file", "evil.pdf", "text/plain", "nope".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/orders/" + orderCode + "/documents")
                        .file(badPdf)
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isBadRequest());

        // 3. Upload 2 real PDFs (5 pages + 2 pages = 7 pages, duplex -> 4 sheets, 7 billable sides * ₹3 = ₹21)
        MockMultipartFile pdf1 = new MockMultipartFile("file", "notes1.pdf", "application/pdf", createPdf(5));
        mockMvc.perform(multipart("/api/orders/" + orderCode + "/documents")
                        .file(pdf1)
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.printedSides").value(5))
                .andExpect(jsonPath("$.estimatedSheets").value(3))
                .andExpect(jsonPath("$.finalTotal").value(15.0));

        MvcResult upload2 = mockMvc.perform(multipart("/api/orders/" + orderCode + "/documents")
                        .file(new MockMultipartFile("file", "notes2.pdf", "application/pdf", createPdf(2)))
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.documentCount").value(2))
                .andExpect(jsonPath("$.totalSourcePages").value(7))
                .andExpect(jsonPath("$.printedSides").value(7))
                .andExpect(jsonPath("$.estimatedSheets").value(4))
                .andExpect(jsonPath("$.finalTotal").value(21.0))
                .andExpect(jsonPath("$.documents[0].storageKey").doesNotExist())
                .andReturn();

        Long firstDocId = objectMapper.readTree(upload2.getResponse().getContentAsString())
                .path("documents").get(0).path("id").asLong();

        // 4. Customer isolation: cust2 CANNOT view cust1's order
        mockMvc.perform(get("/api/orders/" + orderCode).session(cust2))
                .andExpect(status().isNotFound());

        // 5. Unpaid order is EXCLUDED from default operator queue & cannot transition
        mockMvc.perform(get("/api/operator/orders?q=" + orderCode).session(operator))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));

        mockMvc.perform(post("/api/operator/orders/" + orderCode + "/status")
                        .session(operator).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PROCESSING\"}"))
                .andExpect(status().isConflict());

        // 6. Create payment order & verify invalid signature fails
        MvcResult payCreate = mockMvc.perform(post("/api/orders/" + orderCode + "/payments/create")
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("MOCK"))
                .andExpect(jsonPath("$.amount").value(21.0))
                .andReturn();

        String providerOrderId = objectMapper.readTree(payCreate.getResponse().getContentAsString())
                .get("providerOrderId").asText();

        mockMvc.perform(post("/api/orders/" + orderCode + "/payments/verify")
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"providerOrderId\":\"" + providerOrderId + "\",\"providerPaymentId\":\"pay_bad\",\"signature\":\"bad_sig\",\"paymentMethod\":\"UPI\"}"))
                .andExpect(status().isBadRequest());

        // 7. Valid payment verification unlocks pickup details & puts order in operator queue
        mockMvc.perform(post("/api/orders/" + orderCode + "/payments/verify")
                        .session(cust1).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"providerOrderId\":\"" + providerOrderId + "\",\"providerPaymentId\":\"pay_mock_ok_1\",\"signature\":\"" + MockPaymentGateway.MOCK_VALID_SIGNATURE + "\",\"paymentMethod\":\"UPI\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("PAID"))
                .andExpect(jsonPath("$.paymentStatus").value("VERIFIED"))
                .andExpect(jsonPath("$.privatePickupAddress").isNotEmpty())
                .andExpect(jsonPath("$.privatePickupInstructions").isNotEmpty());

        // 8. Operator queue now shows the paid order; invalid transition PAID -> COLLECTED is rejected
        mockMvc.perform(get("/api/operator/orders?q=" + orderCode).session(operator))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)));

        mockMvc.perform(post("/api/operator/orders/" + orderCode + "/status")
                        .session(operator).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COLLECTED\"}"))
                .andExpect(status().isConflict());

        // 9. PDF download: unauthorized for customer (403) & unauthenticated (401), authorized for operator (200)
        mockMvc.perform(get("/api/operator/orders/" + orderCode + "/documents/" + firstDocId + "/download"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/operator/orders/" + orderCode + "/documents/" + firstDocId + "/download").session(cust1))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/operator/orders/" + orderCode + "/documents/" + firstDocId + "/download").session(operator))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition", containsString("attachment")));

        // 10. Valid transitions: PAID -> PROCESSING -> READY_FOR_PICKUP -> COLLECTED
        for (String next : new String[]{"PROCESSING", "READY_FOR_PICKUP", "COLLECTED"}) {
            mockMvc.perform(post("/api/operator/orders/" + orderCode + "/status")
                            .session(operator).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"status\":\"" + next + "\",\"note\":\"Moving to " + next + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.orderStatus").value(next));
        }

        // 11. Dashboard, customers, reports & settings APIs (filter-safe against any prior committed test rows)
        mockMvc.perform(get("/api/operator/dashboard").session(operator))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todaysOrders").isNumber())
                .andExpect(jsonPath("$.todaysVerifiedRevenue").isNumber());

        mockMvc.perform(get("/api/operator/reports").session(operator))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dailyVerifiedRevenue").isNumber())
                .andExpect(jsonPath("$.bwOrders").isNumber());

        mockMvc.perform(get("/api/operator/customers?q=9845012345").session(operator))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(put("/api/operator/settings")
                        .session(operator).cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"publicPickupArea\":\"Home pickup available in Tambaram West.\",\"privatePickupAddress\":\"Updated Mock Addr\",\"privatePickupInstructions\":\"Updated desk note\",\"businessHours\":\"6:00 AM - 12:00 Midnight (Daily)\",\"bwRatePerSide\":3.00,\"colorRatePerSide\":10.00,\"minimumOrderAmount\":10.00,\"acceptingOrders\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.privatePickupAddress").value("Updated Mock Addr"));

        // Verify /api/public/info STILL hides private pickup address after settings update
        mockMvc.perform(get("/api/public/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.privatePickupAddress").doesNotExist())
                .andExpect(jsonPath("$.privatePickupInstructions").doesNotExist());
    }

    @Test
    void enforcesRazorpayWebhookSignatureAndDuplicateIdempotency() throws Exception {
        String payload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_rzp_1\",\"order_id\":\"order_missing\",\"method\":\"upi\"}}}}";
        javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec("test_webhook_secret_wave2".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String validSig = java.util.HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));

        // Invalid signature -> 401
        mockMvc.perform(post("/api/webhooks/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", "invalid_sig")
                        .header("X-Razorpay-Event-Id", "evt_001")
                        .content(payload))
                .andExpect(status().isUnauthorized());

        // First valid webhook -> processed = true
        mockMvc.perform(post("/api/webhooks/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", validSig)
                        .header("X-Razorpay-Event-Id", "evt_001")
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.processed").value(true));

        // Duplicate webhook delivery -> processed = false (idempotent)
        mockMvc.perform(post("/api/webhooks/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", validSig)
                        .header("X-Razorpay-Event-Id", "evt_001")
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.processed").value(false));
    }
}
