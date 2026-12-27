package com.printtogether.controller;

import com.printtogether.dto.CancelOrderRequest;
import com.printtogether.dto.CreateOrderRequest;
import com.printtogether.dto.CreatePaymentResponse;
import com.printtogether.dto.OrderDetailResponse;
import com.printtogether.dto.OrderSummaryDto;
import com.printtogether.dto.VerifyPaymentRequest;
import com.printtogether.exception.ApiException;
import com.printtogether.security.AuthenticatedUser;
import com.printtogether.service.OrderService;
import com.printtogether.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Workstream E: Customer order, multi-PDF upload, tracking, cancellation, and payment endpoints.
 * All endpoints enforce ROLE_CUSTOMER and strict ownership.
 */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final PaymentService paymentService;

    public OrderController(OrderService orderService, PaymentService paymentService) {
        this.orderService = orderService;
        this.paymentService = paymentService;
    }

    @PostMapping
    public ResponseEntity<OrderDetailResponse> createOrder(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        requireUser(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.createOrder(principal.userId(), request));
    }

    @GetMapping
    public ResponseEntity<List<OrderSummaryDto>> listMyOrders(
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        requireUser(principal);
        return ResponseEntity.ok(orderService.listCustomerOrders(principal.userId()));
    }

    @GetMapping("/{orderCode}")
    public ResponseEntity<OrderDetailResponse> getMyOrder(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode
    ) {
        requireUser(principal);
        return ResponseEntity.ok(orderService.getCustomerOrder(principal.userId(), orderCode));
    }

    @PostMapping(value = "/{orderCode}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OrderDetailResponse> uploadDocument(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode,
            @RequestParam("file") MultipartFile file
    ) {
        requireUser(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.uploadDocument(principal.userId(), orderCode, file));
    }

    @DeleteMapping("/{orderCode}/documents/{docId}")
    public ResponseEntity<OrderDetailResponse> deleteDocument(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode,
            @PathVariable Long docId
    ) {
        requireUser(principal);
        return ResponseEntity.ok(orderService.deleteDocument(principal.userId(), orderCode, docId));
    }

    @PostMapping("/{orderCode}/cancel")
    public ResponseEntity<OrderDetailResponse> cancelOrder(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode,
            @Valid @RequestBody CancelOrderRequest request
    ) {
        requireUser(principal);
        return ResponseEntity.ok(orderService.cancelCustomerOrder(principal.userId(), orderCode, request.reason()));
    }

    @PostMapping("/{orderCode}/payments/create")
    public ResponseEntity<CreatePaymentResponse> createPayment(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode
    ) {
        requireUser(principal);
        return ResponseEntity.ok(paymentService.createPayment(principal.userId(), orderCode));
    }

    @PostMapping("/{orderCode}/payments/verify")
    public ResponseEntity<OrderDetailResponse> verifyPayment(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode,
            @Valid @RequestBody VerifyPaymentRequest request
    ) {
        requireUser(principal);
        return ResponseEntity.ok(paymentService.verifyPayment(principal.userId(), orderCode, request));
    }

    private void requireUser(AuthenticatedUser principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
    }
}
