package com.printtogether.controller;

import com.printtogether.dto.CancelOrderRequest;
import com.printtogether.dto.OperatorCustomerDetailResponse;
import com.printtogether.dto.OperatorCustomerSummaryDto;
import com.printtogether.dto.OperatorDashboardResponse;
import com.printtogether.dto.OperatorOrderDetailResponse;
import com.printtogether.dto.OperatorOrderStatusRequest;
import com.printtogether.dto.OperatorReportsResponse;
import com.printtogether.dto.OperatorSettingsResponse;
import com.printtogether.dto.PageResponse;
import com.printtogether.dto.UpdateBusinessSettingsRequest;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.exception.ApiException;
import com.printtogether.security.AuthenticatedUser;
import com.printtogether.service.OperatorOrderService;
import jakarta.validation.Valid;
import org.springframework.core.io.InputStreamResource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * Workstream G: Operator workspace REST APIs.
 * Protected by ROLE_OPERATOR in SecurityConfig.
 */
@RestController
@RequestMapping("/api/operator")
public class OperatorWorkspaceController {

    private final OperatorOrderService operatorOrderService;

    public OperatorWorkspaceController(OperatorOrderService operatorOrderService) {
        this.operatorOrderService = operatorOrderService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<OperatorDashboardResponse> dashboard() {
        return ResponseEntity.ok(operatorOrderService.getDashboard());
    }

    @GetMapping("/orders")
    public ResponseEntity<PageResponse<OperatorOrderDetailResponse>> listOrders(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "status", required = false) OrderStatus status,
            @RequestParam(value = "paymentStatus", required = false) PaymentStatus paymentStatus,
            @RequestParam(value = "date", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(value = "includeUnpaid", defaultValue = "false") boolean includeUnpaid,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(operatorOrderService.listOrders(query, status, paymentStatus, date, includeUnpaid, page, size));
    }

    @GetMapping("/orders/{orderCode}")
    public ResponseEntity<OperatorOrderDetailResponse> getOrder(@PathVariable String orderCode) {
        return ResponseEntity.ok(operatorOrderService.getOrderDetail(orderCode));
    }

    @PostMapping("/orders/{orderCode}/status")
    public ResponseEntity<OperatorOrderDetailResponse> updateStatus(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode,
            @Valid @RequestBody OperatorOrderStatusRequest request
    ) {
        requireOperator(principal);
        return ResponseEntity.ok(operatorOrderService.transitionStatus(
                principal.userId(), orderCode, request.status(), request.note()
        ));
    }

    @PostMapping("/orders/{orderCode}/cancel")
    public ResponseEntity<OperatorOrderDetailResponse> cancelOrder(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String orderCode,
            @Valid @RequestBody CancelOrderRequest request
    ) {
        requireOperator(principal);
        return ResponseEntity.ok(operatorOrderService.cancelOrder(principal.userId(), orderCode, request.reason()));
    }

    @GetMapping("/orders/{orderCode}/documents/{docId}/download")
    public ResponseEntity<InputStreamResource> downloadDocument(
            @PathVariable String orderCode,
            @PathVariable Long docId
    ) {
        OperatorOrderService.DownloadableDocument doc = operatorOrderService.downloadDocument(orderCode, docId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(doc.contentType()));
        headers.setContentDisposition(ContentDisposition.attachment().filename(doc.filename()).build());
        return ResponseEntity.ok()
                .headers(headers)
                .body(new InputStreamResource(doc.stream()));
    }

    @GetMapping("/customers")
    public ResponseEntity<List<OperatorCustomerSummaryDto>> listCustomers(
            @RequestParam(value = "q", required = false) String query
    ) {
        return ResponseEntity.ok(operatorOrderService.listCustomers(query));
    }

    @GetMapping("/customers/{customerId}")
    public ResponseEntity<OperatorCustomerDetailResponse> getCustomer(@PathVariable Long customerId) {
        return ResponseEntity.ok(operatorOrderService.getCustomerDetail(customerId));
    }

    @GetMapping("/reports")
    public ResponseEntity<OperatorReportsResponse> reports() {
        return ResponseEntity.ok(operatorOrderService.getReports());
    }

    @GetMapping("/settings")
    public ResponseEntity<OperatorSettingsResponse> getSettings() {
        return ResponseEntity.ok(operatorOrderService.getSettings());
    }

    @PutMapping("/settings")
    public ResponseEntity<OperatorSettingsResponse> updateSettings(
            @Valid @RequestBody UpdateBusinessSettingsRequest request
    ) {
        return ResponseEntity.ok(operatorOrderService.updateSettings(request));
    }

    private void requireOperator(AuthenticatedUser principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
    }
}
