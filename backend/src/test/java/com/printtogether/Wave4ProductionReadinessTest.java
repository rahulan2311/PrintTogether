package com.printtogether;

import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderDocument;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.OtpRateEvent;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintOrder;
import com.printtogether.entity.PrintSides;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.OrderDocumentRepository;
import com.printtogether.repository.OtpChallengeRepository;
import com.printtogether.repository.OtpRateEventRepository;
import com.printtogether.repository.PrintOrderRepository;
import com.printtogether.repository.UserRepository;
import com.printtogether.security.ClientIpResolver;
import com.printtogether.service.DocumentRetentionService;
import com.printtogether.service.OperatorOrderService;
import com.printtogether.service.OtpService;
import com.printtogether.storage.FileStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Wave4ProductionReadinessTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private OtpChallengeRepository otpChallengeRepository;

    @Autowired
    private OtpRateEventRepository otpRateEventRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PrintOrderRepository orderRepository;

    @Autowired
    private OrderDocumentRepository documentRepository;

    @Autowired
    private FileStorageService fileStorageService;

    @Autowired
    private DocumentRetentionService documentRetentionService;

    @Autowired
    private OperatorOrderService operatorOrderService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void securityHeadersAreReturnedOnApiEndpoints() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"));
    }

    @Test
    void clientIpResolverIgnoresProxyHeadersWhenDisabled() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.5");
        req.addHeader("X-Forwarded-For", "203.0.113.99, 10.0.0.5");

        ClientIpResolver untrusted = new ClientIpResolver(false);
        assertEquals("10.0.0.5", untrusted.resolve(req));

        ClientIpResolver trusted = new ClientIpResolver(true);
        assertEquals("203.0.113.99", trusted.resolve(req));
    }

    @Test
    @Transactional
    void otpServiceEnforcesPerIpAndPerMobileRateLimits() {
        String ip = "198.51.100.42";
        String mobile = "+919876543299";

        for (int i = 0; i < 2; i++) {
            OtpRateEvent ev = new OtpRateEvent();
            ev.setMobile(mobile);
            ev.setClientIp(ip);
            ev.setCreatedAt(Instant.now().minusSeconds(60));
            otpRateEventRepository.saveAndFlush(ev);
        }

        OtpService strictIpService = new OtpService(
                otpChallengeRepository,
                otpRateEventRepository,
                userRepository,
                passwordEncoder,
                Optional.of((m, code) -> {}),
                300, 1, 5,
                2, 900, 5, 10
        );
        ApiException ipEx = assertThrows(ApiException.class, () -> strictIpService.requestOtp("9876543299", ip));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ipEx.getStatus());

        OtpService strictHourlyService = new OtpService(
                otpChallengeRepository,
                otpRateEventRepository,
                userRepository,
                passwordEncoder,
                Optional.of((m, code) -> {}),
                300, 1, 5,
                20, 900, 2, 10
        );
        ApiException hourEx = assertThrows(ApiException.class, () -> strictHourlyService.requestOtp("9876543299", "198.51.100.43"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, hourEx.getStatus());
    }

    @Test
    void retentionDryRunNeverDeletesActiveOrderDocuments() {
        User customer = createCustomer("+919876509001");
        PrintOrder activeOrder = createOrder(customer, "PT-W4-ACT-" + System.nanoTime(), OrderStatus.PAID, PaymentStatus.VERIFIED);
        String key = fileStorageService.store("%PDF-1.4\n%%EOF".getBytes(StandardCharsets.UTF_8), ".pdf");
        OrderDocument doc = new OrderDocument();
        doc.setOrder(activeOrder);
        doc.setOriginalFilename("active.pdf");
        doc.setStorageKey(key);
        doc.setContentType("application/pdf");
        doc.setSizeBytes(14);
        doc.setPageCount(1);
        documentRepository.saveAndFlush(doc);

        DocumentRetentionService.CleanupReport report = documentRetentionService.runCleanup(true);
        assertTrue(report.dryRun());
        assertEquals(0, report.purgedCount());
        assertTrue(fileStorageService.exists(key));

        // Ensure even non-dry-run preserves active PAID orders
        documentRetentionService.runCleanup(false);
        assertTrue(fileStorageService.exists(key));
        assertFalse(documentRepository.findById(doc.getId()).orElseThrow().getDeletedAt() != null);

        // Clean up test file
        fileStorageService.delete(key);
    }

    @Test
    void operatorDatabasePaginationFiltersPaidAndSearchProperly() {
        User customer = createCustomer("+919876509002");
        String paidCode = "PT-W4-PAID-" + (System.nanoTime() % 100000);
        String unpaidCode = "PT-W4-UNPD-" + (System.nanoTime() % 100000);
        createOrder(customer, paidCode, OrderStatus.PAID, PaymentStatus.VERIFIED);
        createOrder(customer, unpaidCode, OrderStatus.AWAITING_PAYMENT, PaymentStatus.PENDING);

        var paidOnly = operatorOrderService.listOrders("PT-W4-", null, null, null, false, 0, 10);
        assertTrue(paidOnly.content().stream().anyMatch(o -> o.orderCode().equals(paidCode)));
        assertTrue(paidOnly.content().stream().noneMatch(o -> o.orderCode().equals(unpaidCode)));

        var withUnpaid = operatorOrderService.listOrders(unpaidCode, null, null, null, true, 0, 10);
        assertEquals(1, withUnpaid.totalElements());
        assertEquals(unpaidCode, withUnpaid.content().getFirst().orderCode());
    }

    private User createCustomer(String mobile) {
        return userRepository.findByMobile(mobile).orElseGet(() -> {
            User u = new User();
            u.setRole(UserRole.CUSTOMER);
            u.setFullName("Wave4 Test Customer");
            u.setMobile(mobile);
            u.setActive(true);
            return userRepository.saveAndFlush(u);
        });
    }

    private PrintOrder createOrder(User customer, String code, OrderStatus orderStatus, PaymentStatus paymentStatus) {
        PrintOrder o = new PrintOrder();
        o.setOrderCode(code);
        o.setCustomer(customer);
        o.setOrderStatus(orderStatus);
        o.setPaymentStatus(paymentStatus);
        o.setColorMode(ColorMode.BW);
        o.setPageSelection(PageSelection.ALL);
        o.setCopies(1);
        o.setPrintSides(PrintSides.SINGLE);
        o.setDocumentCount(1);
        o.setTotalSourcePages(4);
        o.setSelectedPagesTotal(4);
        o.setPrintedSides(4);
        o.setEstimatedSheets(4);
        o.setRatePerSide(new BigDecimal("3.00"));
        o.setSubtotal(new BigDecimal("12.00"));
        o.setMinimumOrderAdjustment(BigDecimal.ZERO);
        o.setFinalTotal(new BigDecimal("12.00"));
        return orderRepository.saveAndFlush(o);
    }
}
