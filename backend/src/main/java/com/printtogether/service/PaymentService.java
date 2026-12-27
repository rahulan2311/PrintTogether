package com.printtogether.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.printtogether.dto.CreatePaymentResponse;
import com.printtogether.dto.OrderDetailResponse;
import com.printtogether.dto.VerifyPaymentRequest;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.Payment;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintOrder;
import com.printtogether.exception.ApiException;
import com.printtogether.payment.PaymentGateway;
import com.printtogether.payment.PaymentOrderResult;
import com.printtogether.payment.RazorpaySignatureVerifier;
import com.printtogether.repository.PaymentRepository;
import com.printtogether.repository.PrintOrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.Optional;

/**
 * Workstream E: Payment orchestration, server-side signature verification,
 * and concurrency-safe idempotent Razorpay webhook processing.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final OrderService orderService;
    private final PrintOrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final WebhookEventTxHelper webhookEventTxHelper;
    private final TransactionTemplate transactionTemplate;
    private final Optional<PaymentGateway> paymentGateway;
    private final RazorpaySignatureVerifier signatureVerifier;
    private final ObjectMapper objectMapper;
    private final String webhookSecret;

    public PaymentService(
            OrderService orderService,
            PrintOrderRepository orderRepository,
            PaymentRepository paymentRepository,
            WebhookEventTxHelper webhookEventTxHelper,
            PlatformTransactionManager transactionManager,
            Optional<PaymentGateway> paymentGateway,
            RazorpaySignatureVerifier signatureVerifier,
            ObjectMapper objectMapper,
            @Value("${app.razorpay.webhook-secret:}") String webhookSecret
    ) {
        this.orderService = orderService;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.webhookEventTxHelper = webhookEventTxHelper;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.paymentGateway = paymentGateway;
        this.signatureVerifier = signatureVerifier;
        this.objectMapper = objectMapper;
        this.webhookSecret = webhookSecret;
    }

    @Transactional
    public CreatePaymentResponse createPayment(Long customerId, String orderCode) {
        PrintOrder order = orderService.loadOwnedOrder(customerId, orderCode);
        if (order.getOrderStatus() != OrderStatus.AWAITING_PAYMENT) {
            throw new ApiException(HttpStatus.CONFLICT, "Order is not awaiting payment.");
        }
        if (order.getDocumentCount() < 1 || order.getFinalTotal().signum() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Upload at least one PDF before paying.");
        }

        PaymentGateway gateway = paymentGateway.orElseThrow(() -> new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Payment gateway is not configured."
        ));

        PaymentOrderResult result = gateway.createPaymentOrder(order.getOrderCode(), order.getFinalTotal(), "INR");

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setProvider(result.provider());
        payment.setProviderOrderId(result.providerOrderId());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(result.amount());
        payment.setCurrency(result.currency());
        paymentRepository.save(payment);

        return new CreatePaymentResponse(
                order.getOrderCode(),
                result.provider(),
                result.providerOrderId(),
                result.amount(),
                result.currency(),
                result.mock()
        );
    }

    @Transactional
    public OrderDetailResponse verifyPayment(Long customerId, String orderCode, VerifyPaymentRequest request) {
        PrintOrder order = orderService.loadOwnedOrder(customerId, orderCode);

        // Idempotency: if already paid & verified, return current order state safely
        if (order.getPaymentStatus() == PaymentStatus.VERIFIED && order.getOrderStatus() != OrderStatus.AWAITING_PAYMENT) {
            return orderService.toCustomerDetail(order, orderService.loadSettings());
        }

        Payment payment = paymentRepository.findByProviderOrderId(request.providerOrderId())
                .filter(p -> p.getOrder().getId().equals(order.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Payment order not found."));

        PaymentGateway gateway = paymentGateway.orElseThrow(() -> new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Payment gateway is not configured."
        ));

        boolean valid = gateway.verifyPaymentSignature(
                request.providerOrderId(),
                request.providerPaymentId(),
                request.signature()
        );
        if (!valid) {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
            order.setPaymentStatus(PaymentStatus.FAILED);
            orderRepository.save(order);
            orderService.recordHistory(
                    order,
                    order.getOrderStatus(),
                    order.getOrderStatus(),
                    "Payment signature verification failed.",
                    "SYSTEM",
                    null
            );
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment verification failed.");
        }

        markOrderPaid(order, payment, request.providerPaymentId(), request.paymentMethod());
        return orderService.toCustomerDetail(order, orderService.loadSettings());
    }

    /**
     * Concurrency-safe, idempotent Razorpay webhook processor with isolated transaction boundaries:
     * 1. Verify HMAC-SHA256 signature & parse JSON (no DB transaction).
     * 2. Reserve event in its own REQUIRES_NEW transaction (unique-key conflict never poisons payment tx).
     * 3. Execute payment/order transition in its own dedicated transaction.
     * 4. Mark event PROCESSED only after payment tx commits; mark FAILED if it throws so retries recover.
     */
    public boolean processRazorpayWebhook(String rawBody, String signatureHeader, String eventIdHeader) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Webhook secret is not configured.");
        }
        if (!signatureVerifier.verifyWebhookSignature(rawBody, signatureHeader, webhookSecret)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid webhook signature.");
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawBody);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Malformed webhook payload.");
        }

        String eventType = root.path("event").asText("unknown");
        JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
        String providerOrderId = paymentEntity.path("order_id").asText(null);
        String providerPaymentId = paymentEntity.path("id").asText(null);
        String method = paymentEntity.path("method").asText(null);

        String eventId = (eventIdHeader != null && !eventIdHeader.isBlank())
                ? eventIdHeader.trim()
                : eventType + ":" + (providerPaymentId != null ? providerPaymentId : providerOrderId);

        WebhookEventTxHelper.ReserveOutcome outcome;
        try {
            outcome = webhookEventTxHelper.tryReserve("RAZORPAY", eventId, eventType, providerPaymentId);
        } catch (DataIntegrityViolationException concurrentRace) {
            // Another thread inserted the same (provider, event_id) simultaneously.
            // Because tryReserve ran in REQUIRES_NEW, that rollback is isolated and safe.
            log.info("Concurrent duplicate Razorpay webhook ignored event={}", eventId);
            return false;
        }

        if (outcome != WebhookEventTxHelper.ReserveOutcome.RESERVED) {
            log.info("Duplicate Razorpay webhook skipped event={} outcome={}", eventId, outcome);
            return false;
        }

        try {
            if (providerOrderId != null && !providerOrderId.isBlank()) {
                transactionTemplate.executeWithoutResult(status -> applyWebhookPaymentEvent(
                        eventType, providerOrderId, providerPaymentId, method
                ));
            }
            webhookEventTxHelper.markProcessed("RAZORPAY", eventId);
            return true;
        } catch (RuntimeException ex) {
            webhookEventTxHelper.markFailed("RAZORPAY", eventId, ex.getMessage());
            throw ex;
        }
    }

    protected void applyWebhookPaymentEvent(
            String eventType,
            String providerOrderId,
            String providerPaymentId,
            String method
    ) {
        paymentRepository.findByProviderOrderId(providerOrderId).ifPresent(payment -> {
            PrintOrder order = payment.getOrder();
            if ("payment.captured".equals(eventType)) {
                markOrderPaid(order, payment, providerPaymentId, method);
            } else if ("payment.failed".equals(eventType) && payment.getStatus() == PaymentStatus.PENDING) {
                payment.setStatus(PaymentStatus.FAILED);
                paymentRepository.save(payment);
                if (order.getPaymentStatus() == PaymentStatus.PENDING) {
                    order.setPaymentStatus(PaymentStatus.FAILED);
                    orderRepository.save(order);
                    orderService.recordHistory(
                            order,
                            order.getOrderStatus(),
                            order.getOrderStatus(),
                            "Payment failed via webhook.",
                            "SYSTEM",
                            null
                    );
                }
            }
        });
    }

    private void markOrderPaid(PrintOrder order, Payment payment, String providerPaymentId, String method) {
        if (order.getPaymentStatus() == PaymentStatus.VERIFIED && payment.getStatus() == PaymentStatus.VERIFIED) {
            return;
        }
        payment.setProviderPaymentId(providerPaymentId);
        if (method != null && !method.isBlank()) {
            payment.setPaymentMethod(method.trim());
        }
        payment.setStatus(PaymentStatus.VERIFIED);
        payment.setVerifiedAt(Instant.now());
        paymentRepository.save(payment);

        OrderStatus previous = order.getOrderStatus();
        order.setPaymentStatus(PaymentStatus.VERIFIED);
        if (previous == OrderStatus.AWAITING_PAYMENT) {
            order.setOrderStatus(OrderStatus.PAID);
        }
        orderRepository.save(order);

        orderService.recordHistory(
                order,
                previous,
                order.getOrderStatus(),
                "Payment verified (" + payment.getProvider() + ").",
                "SYSTEM",
                null
        );
    }
}
