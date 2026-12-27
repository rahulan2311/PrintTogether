package com.printtogether;

import com.printtogether.dto.CreateOrderRequest;
import com.printtogether.dto.OrderDetailResponse;
import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.Payment;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PaymentWebhookEvent;
import com.printtogether.entity.PrintOrder;
import com.printtogether.entity.PrintSides;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.OrderDocumentRepository;
import com.printtogether.repository.OrderStatusHistoryRepository;
import com.printtogether.repository.PaymentRepository;
import com.printtogether.repository.PaymentWebhookEventRepository;
import com.printtogether.repository.PrintOrderRepository;
import com.printtogether.repository.UserRepository;
import com.printtogether.service.OperatorOrderService;
import com.printtogether.service.OrderService;
import com.printtogether.service.PaymentService;
import com.printtogether.service.WebhookEventTxHelper;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.razorpay.webhook-secret=wave21_test_secret",
        "app.storage.local-dir=${java.io.tmpdir}/printtogether-wave21-uploads"
})
class Wave21TransactionSafetyTest {

    private static final String WEBHOOK_SECRET = "wave21_test_secret";

    @Autowired private OrderService orderService;
    @Autowired private OperatorOrderService operatorOrderService;
    @Autowired private PaymentService paymentService;
    @Autowired private WebhookEventTxHelper webhookEventTxHelper;
    @Autowired private PaymentWebhookEventRepository webhookEventRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PrintOrderRepository orderRepository;
    @Autowired private OrderDocumentRepository documentRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private OrderStatusHistoryRepository historyRepository;
    @Autowired private PlatformTransactionManager txManager;

    private TransactionTemplate txTemplate;
    private Path storageDir;

    @BeforeEach
    void setUp() throws Exception {
        txTemplate = new TransactionTemplate(txManager);
        storageDir = Path.of(System.getProperty("java.io.tmpdir"), "printtogether-wave21-uploads");
        Files.createDirectories(storageDir);
    }

    private byte[] createPdf(int pages) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (int i = 0; i < pages; i++) {
                doc.addPage(new PDPage());
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private String sign(String payload) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(WEBHOOK_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }

    private User createUser(UserRole role) {
        User u = new User();
        u.setRole(role);
        u.setFullName(role.name() + " User");
        u.setMobile("+919" + String.format("%09d", Math.abs(UUID.randomUUID().hashCode() % 1_000_000_000)));
        u.setActive(true);
        return userRepository.save(u);
    }

    @Test
    void concurrentDuplicateWebhooksProcessExactlyOnceWithoutRollbackException() throws Exception {
        User customer = createUser(UserRole.CUSTOMER);
        OrderDetailResponse draft = orderService.createOrder(customer.getId(),
                new CreateOrderRequest(ColorMode.BW, PageSelection.ALL, null, 1, PrintSides.SINGLE));
        orderService.uploadDocument(customer.getId(), draft.orderCode(),
                new MockMultipartFile("file", "a.pdf", "application/pdf", createPdf(4)));

        PrintOrder order = orderRepository.findByOrderCode(draft.orderCode()).orElseThrow();
        String providerOrderId = "order_conc_" + UUID.randomUUID().toString().substring(0, 8);
        String providerPaymentId = "pay_conc_" + UUID.randomUUID().toString().substring(0, 8);

        Payment p = new Payment();
        p.setOrder(order);
        p.setProvider("RAZORPAY");
        p.setProviderOrderId(providerOrderId);
        p.setStatus(PaymentStatus.PENDING);
        p.setAmount(order.getFinalTotal());
        p.setCurrency("INR");
        paymentRepository.save(p);

        String eventId = "evt_conc_" + UUID.randomUUID().toString().substring(0, 8);
        String payload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\""
                + providerPaymentId + "\",\"order_id\":\"" + providerOrderId + "\",\"method\":\"upi\"}}}}";
        String sig = sign(payload);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> f1 = pool.submit(() -> {
                ready.countDown();
                go.await();
                return paymentService.processRazorpayWebhook(payload, sig, eventId);
            });
            Future<Boolean> f2 = pool.submit(() -> {
                ready.countDown();
                go.await();
                return paymentService.processRazorpayWebhook(payload, sig, eventId);
            });

            assertTrue(ready.await(5, TimeUnit.SECONDS));
            go.countDown();

            boolean r1 = f1.get(10, TimeUnit.SECONDS);
            boolean r2 = f2.get(10, TimeUnit.SECONDS);

            // Exactly one thread processed it; the other safely acknowledged duplicate as false
            assertEquals(1, (r1 ? 1 : 0) + (r2 ? 1 : 0));

            PaymentWebhookEvent event = webhookEventRepository.findByProviderAndEventId("RAZORPAY", eventId).orElseThrow();
            assertEquals(PaymentWebhookEvent.STATUS_PROCESSED, event.getStatus());

            PrintOrder updated = orderRepository.findByOrderCode(draft.orderCode()).orElseThrow();
            assertEquals(OrderStatus.PAID, updated.getOrderStatus());
            assertEquals(PaymentStatus.VERIFIED, updated.getPaymentStatus());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void failedWebhookEventCanBeRetriedAndRecoversToProcessed() {
        String eventId = "evt_retry_" + UUID.randomUUID().toString().substring(0, 8);
        assertEquals(
                WebhookEventTxHelper.ReserveOutcome.RESERVED,
                webhookEventTxHelper.tryReserve("RAZORPAY", eventId, "payment.captured", "pay_1")
        );

        webhookEventTxHelper.markFailed("RAZORPAY", eventId, "Simulated transient DB error");
        PaymentWebhookEvent failed = webhookEventRepository.findByProviderAndEventId("RAZORPAY", eventId).orElseThrow();
        assertEquals(PaymentWebhookEvent.STATUS_FAILED, failed.getStatus());
        assertNotNull(failed.getLastError());

        // Retry must reopen the failed event cleanly
        assertEquals(
                WebhookEventTxHelper.ReserveOutcome.RESERVED,
                webhookEventTxHelper.tryReserve("RAZORPAY", eventId, "payment.captured", "pay_1")
        );
        webhookEventTxHelper.markProcessed("RAZORPAY", eventId);

        // Once PROCESSED, duplicates must be skipped
        assertEquals(
                WebhookEventTxHelper.ReserveOutcome.ALREADY_PROCESSED,
                webhookEventTxHelper.tryReserve("RAZORPAY", eventId, "payment.captured", "pay_1")
        );
    }

    @Test
    void uploadAndDeleteSynchronizePhysicalFilesWithTransactionOutcome() throws Exception {
        User customer = createUser(UserRole.CUSTOMER);
        User otherCustomer = createUser(UserRole.CUSTOMER);
        OrderDetailResponse draft = orderService.createOrder(customer.getId(),
                new CreateOrderRequest(ColorMode.BW, PageSelection.ALL, null, 1, PrintSides.SINGLE));
        byte[] pdfBytes = createPdf(2);

        // 1. Upload inside a rolled-back transaction -> physical file must NOT remain
        long filesBeforeRollback = countFiles(storageDir);
        txTemplate.executeWithoutResult(status -> {
            orderService.uploadDocument(customer.getId(), draft.orderCode(),
                    new MockMultipartFile("file", "rollback.pdf", "application/pdf", pdfBytes));
            status.setRollbackOnly();
        });
        assertEquals(filesBeforeRollback, countFiles(storageDir));

        // 2. Upload committed -> physical file MUST remain
        OrderDetailResponse uploaded = orderService.uploadDocument(customer.getId(), draft.orderCode(),
                new MockMultipartFile("file", "keep.pdf", "application/pdf", pdfBytes));
        Long docId = uploaded.documents().get(0).id();
        long filesAfterUpload = countFiles(storageDir);
        assertEquals(filesBeforeRollback + 1, filesAfterUpload);

        // 3. Another customer cannot upload or delete on this order (404)
        assertThrows(ApiException.class, () -> orderService.deleteDocument(otherCustomer.getId(), draft.orderCode(), docId));
        assertThrows(ApiException.class, () -> orderService.uploadDocument(otherCustomer.getId(), draft.orderCode(),
                new MockMultipartFile("file", "intrude.pdf", "application/pdf", pdfBytes)));

        // 4. Delete inside a rolled-back transaction -> physical file MUST still remain
        txTemplate.executeWithoutResult(status -> {
            orderService.deleteDocument(customer.getId(), draft.orderCode(), docId);
            status.setRollbackOnly();
        });
        assertEquals(filesAfterUpload, countFiles(storageDir));

        // 5. Committed delete -> physical file MUST be removed
        orderService.deleteDocument(customer.getId(), draft.orderCode(), docId);
        assertEquals(filesBeforeRollback, countFiles(storageDir));
    }

    @Test
    void enforcesMaxFilesPerOrderCancellationPrivacyAndRevenueExclusions() throws Exception {
        User customer = createUser(UserRole.CUSTOMER);
        User operator = createUser(UserRole.OPERATOR);
        byte[] pdfBytes = createPdf(1);

        // Upload 10 PDFs OK; 11th rejected
        OrderDetailResponse draft = orderService.createOrder(customer.getId(),
                new CreateOrderRequest(ColorMode.BW, PageSelection.ALL, null, 1, PrintSides.SINGLE));
        for (int i = 1; i <= 10; i++) {
            orderService.uploadDocument(customer.getId(), draft.orderCode(),
                    new MockMultipartFile("file", "p" + i + ".pdf", "application/pdf", pdfBytes));
        }
        assertThrows(ApiException.class, () -> orderService.uploadDocument(customer.getId(), draft.orderCode(),
                new MockMultipartFile("file", "p11.pdf", "application/pdf", pdfBytes)));

        // Capture baseline verified revenue (AWAITING_PAYMENT draft must NOT count)
        BigDecimal revBefore = operatorOrderService.getReports().dailyVerifiedRevenue();

        // Mark paid directly, move to PROCESSING, verify customer cancellation is blocked (409)
        PrintOrder order = orderRepository.findByOrderCode(draft.orderCode()).orElseThrow();
        order.setPaymentStatus(PaymentStatus.VERIFIED);
        order.setOrderStatus(OrderStatus.PAID);
        orderRepository.save(order);

        BigDecimal revAfterPaid = operatorOrderService.getReports().dailyVerifiedRevenue();
        assertEquals(0, order.getFinalTotal().compareTo(revAfterPaid.subtract(revBefore)));

        operatorOrderService.transitionStatus(operator.getId(), draft.orderCode(), OrderStatus.PROCESSING, "Started");
        assertThrows(ApiException.class, () ->
                orderService.cancelCustomerOrder(customer.getId(), draft.orderCode(), "Too late to cancel"));

        // Operator cancels -> moves to REFUND_PENDING, audits operator actor, and re-locks pickup address
        operatorOrderService.cancelOrder(operator.getId(), draft.orderCode(), "Paper jam refund requested");
        OrderDetailResponse afterCancel = orderService.getCustomerOrder(customer.getId(), draft.orderCode());
        assertEquals(OrderStatus.REFUND_PENDING, afterCancel.orderStatus());
        assertNull(afterCancel.privatePickupAddress());
        assertNull(afterCancel.privatePickupInstructions());

        List<String> actors = historyRepository.findByOrderIdOrderByCreatedAtAsc(order.getId())
                .stream().map(h -> h.getActorRole()).toList();
        assertTrue(actors.contains("OPERATOR"));
    }

    private long countFiles(Path dir) throws Exception {
        try (var stream = Files.list(dir)) {
            return stream.filter(Files::isRegularFile).count();
        }
    }
}
