package com.printtogether.service;

import com.printtogether.dto.CreateOrderRequest;
import com.printtogether.dto.OrderDetailResponse;
import com.printtogether.dto.OrderDocumentDto;
import com.printtogether.dto.OrderStatusHistoryDto;
import com.printtogether.dto.OrderSummaryDto;
import com.printtogether.dto.PriceEstimateResponse;
import com.printtogether.entity.BusinessSettings;
import com.printtogether.entity.OrderDocument;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.OrderStatusHistory;
import com.printtogether.entity.PageSelection;
import com.printtogether.entity.Payment;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintOrder;
import com.printtogether.entity.User;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.BusinessSettingsRepository;
import com.printtogether.repository.OrderDocumentRepository;
import com.printtogether.repository.OrderStatusHistoryRepository;
import com.printtogether.repository.PaymentRepository;
import com.printtogether.repository.PrintOrderRepository;
import com.printtogether.repository.UserRepository;
import com.printtogether.storage.FileStorageService;
import com.printtogether.storage.PdfValidationService;
import com.printtogether.storage.ValidatedPdf;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Year;
import java.util.List;

/**
 * Workstream E: Customer order creation, multi-PDF upload orchestration,
 * server-side pricing snapshots, ownership isolation, and pickup privacy enforcement.
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final PrintOrderRepository orderRepository;
    private final OrderDocumentRepository documentRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final PaymentRepository paymentRepository;
    private final BusinessSettingsRepository settingsRepository;
    private final UserRepository userRepository;
    private final PdfValidationService pdfValidationService;
    private final FileStorageService fileStorageService;
    private final PricingService pricingService;
    private final int maxFilesPerOrder;
    private final long maxTotalOrderBytes;

    public OrderService(
            PrintOrderRepository orderRepository,
            OrderDocumentRepository documentRepository,
            OrderStatusHistoryRepository historyRepository,
            PaymentRepository paymentRepository,
            BusinessSettingsRepository settingsRepository,
            UserRepository userRepository,
            PdfValidationService pdfValidationService,
            FileStorageService fileStorageService,
            PricingService pricingService,
            @Value("${app.storage.max-files-per-order:10}") int maxFilesPerOrder,
            @Value("${app.storage.max-total-order-bytes:104857600}") long maxTotalOrderBytes
    ) {
        this.orderRepository = orderRepository;
        this.documentRepository = documentRepository;
        this.historyRepository = historyRepository;
        this.paymentRepository = paymentRepository;
        this.settingsRepository = settingsRepository;
        this.userRepository = userRepository;
        this.pdfValidationService = pdfValidationService;
        this.fileStorageService = fileStorageService;
        this.pricingService = pricingService;
        this.maxFilesPerOrder = maxFilesPerOrder;
        this.maxTotalOrderBytes = maxTotalOrderBytes;
    }

    @Transactional
    public OrderDetailResponse createOrder(Long customerId, CreateOrderRequest request) {
        BusinessSettings settings = loadSettings();
        if (!settings.isAcceptingOrders()) {
            throw new ApiException(HttpStatus.CONFLICT, "Orders are temporarily paused. Please try again later.");
        }
        if (request.pageSelection() == PageSelection.CUSTOM
                && (request.customPageRange() == null || request.customPageRange().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a custom page range such as 1-3, 5.");
        }

        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found."));

        PrintOrder order = new PrintOrder();
        order.setOrderCode(generateUniqueOrderCode());
        order.setCustomer(customer);
        order.setOrderStatus(OrderStatus.AWAITING_PAYMENT);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setColorMode(request.colorMode());
        order.setPageSelection(request.pageSelection());
        order.setCustomPageRange(
                request.pageSelection() == PageSelection.CUSTOM ? request.customPageRange().trim() : null
        );
        order.setCopies(request.copies());
        order.setPrintSides(request.printSides());

        // Zero pricing snapshot until PDFs are uploaded
        order.setDocumentCount(0);
        order.setTotalSourcePages(0);
        order.setSelectedPagesTotal(0);
        order.setPrintedSides(0);
        order.setEstimatedSheets(0);
        order.setRatePerSide(request.colorMode().name().equals("COLOR")
                ? settings.getColorRatePerSide()
                : settings.getBwRatePerSide());
        order.setSubtotal(BigDecimal.ZERO);
        order.setMinimumOrderAdjustment(BigDecimal.ZERO);
        order.setFinalTotal(BigDecimal.ZERO);

        order = orderRepository.save(order);
        recordHistory(order, null, OrderStatus.AWAITING_PAYMENT, "Order draft created.", "CUSTOMER", customer);

        return toCustomerDetail(order, settings);
    }

    @Transactional
    public OrderDetailResponse uploadDocument(Long customerId, String orderCode, MultipartFile file) {
        PrintOrder order = loadOwnedOrder(customerId, orderCode);
        ensureEditable(order);

        List<OrderDocument> existingDocs = documentRepository.findByOrderIdOrderByIdAsc(order.getId());
        if (existingDocs.size() >= maxFilesPerOrder) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum of " + maxFilesPerOrder + " PDFs allowed per order."
            );
        }

        ValidatedPdf validated = pdfValidationService.validate(file);

        long currentTotalBytes = existingDocs.stream().mapToLong(OrderDocument::getSizeBytes).sum();
        if (currentTotalBytes + validated.sizeBytes() > maxTotalOrderBytes) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Total upload size for this order exceeds limit.");
        }

        // Validate custom page range against the new document BEFORE storing to avoid orphan files
        BusinessSettings settings = loadSettings();
        List<Integer> newPageCounts = new java.util.ArrayList<>(existingDocs.stream()
                .map(OrderDocument::getPageCount)
                .toList());
        newPageCounts.add(validated.pageCount());
        PriceEstimateResponse newPrice = pricingService.calculate(
                newPageCounts,
                order.getColorMode(),
                order.getPageSelection(),
                order.getCustomPageRange(),
                order.getCopies(),
                order.getPrintSides(),
                settings.getBwRatePerSide(),
                settings.getColorRatePerSide(),
                settings.getMinimumOrderAmount()
        );

        String storageKey = fileStorageService.store(validated.content(), ".pdf");
        registerRollbackCleanup(storageKey);

        OrderDocument doc = new OrderDocument();
        doc.setOrder(order);
        doc.setOriginalFilename(validated.originalFilename());
        doc.setStorageKey(storageKey);
        doc.setContentType(validated.contentType());
        doc.setSizeBytes(validated.sizeBytes());
        doc.setPageCount(validated.pageCount());
        documentRepository.save(doc);

        applyPriceSnapshot(order, newPrice);
        orderRepository.save(order);

        return toCustomerDetail(order, settings);
    }

    @Transactional
    public OrderDetailResponse deleteDocument(Long customerId, String orderCode, Long docId) {
        PrintOrder order = loadOwnedOrder(customerId, orderCode);
        ensureEditable(order);

        OrderDocument doc = documentRepository.findById(docId)
                .filter(d -> d.getOrder().getId().equals(order.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document not found in this order."));

        String storageKey = doc.getStorageKey();
        documentRepository.delete(doc);

        List<OrderDocument> remaining = documentRepository.findByOrderIdOrderByIdAsc(order.getId());
        BusinessSettings settings = loadSettings();
        if (remaining.isEmpty()) {
            order.setDocumentCount(0);
            order.setTotalSourcePages(0);
            order.setSelectedPagesTotal(0);
            order.setPrintedSides(0);
            order.setEstimatedSheets(0);
            order.setSubtotal(BigDecimal.ZERO);
            order.setMinimumOrderAdjustment(BigDecimal.ZERO);
            order.setFinalTotal(BigDecimal.ZERO);
        } else {
            PriceEstimateResponse newPrice = pricingService.calculate(
                    remaining.stream().map(OrderDocument::getPageCount).toList(),
                    order.getColorMode(),
                    order.getPageSelection(),
                    order.getCustomPageRange(),
                    order.getCopies(),
                    order.getPrintSides(),
                    settings.getBwRatePerSide(),
                    settings.getColorRatePerSide(),
                    settings.getMinimumOrderAmount()
            );
            applyPriceSnapshot(order, newPrice);
        }
        orderRepository.save(order);
        registerPostCommitDelete(storageKey);

        return toCustomerDetail(order, settings);
    }

    @Transactional(readOnly = true)
    public List<OrderSummaryDto> listCustomerOrders(Long customerId) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(o -> new OrderSummaryDto(
                        o.getOrderCode(),
                        o.getOrderStatus(),
                        o.getPaymentStatus(),
                        o.getColorMode(),
                        o.getPageSelection(),
                        o.getCopies(),
                        o.getPrintSides(),
                        o.getDocumentCount(),
                        o.getPrintedSides(),
                        o.getEstimatedSheets(),
                        o.getFinalTotal(),
                        o.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderDetailResponse getCustomerOrder(Long customerId, String orderCode) {
        PrintOrder order = loadOwnedOrder(customerId, orderCode);
        return toCustomerDetail(order, loadSettings());
    }

    @Transactional
    public OrderDetailResponse cancelCustomerOrder(Long customerId, String orderCode, String reason) {
        PrintOrder order = loadOwnedOrder(customerId, orderCode);
        OrderStatus previous = order.getOrderStatus();
        if (previous != OrderStatus.AWAITING_PAYMENT && previous != OrderStatus.PAID) {
            throw new ApiException(HttpStatus.CONFLICT, "Order cannot be cancelled once printing has started.");
        }

        OrderStatus next = (order.getPaymentStatus() == PaymentStatus.VERIFIED)
                ? OrderStatus.REFUND_PENDING
                : OrderStatus.CANCELLED;

        order.setOrderStatus(next);
        order.setCancelReason(reason.trim());
        if (order.getPaymentStatus() == PaymentStatus.VERIFIED) {
            order.setPaymentStatus(PaymentStatus.REFUND_PENDING);
            paymentRepository.findByOrderIdOrderByCreatedAtDesc(order.getId()).stream()
                    .filter(p -> p.getStatus() == PaymentStatus.VERIFIED)
                    .forEach(p -> {
                        p.setStatus(PaymentStatus.REFUND_PENDING);
                        paymentRepository.save(p);
                    });
        }
        orderRepository.save(order);
        recordHistory(order, previous, next, "Cancelled by customer: " + reason.trim(), "CUSTOMER", order.getCustomer());

        return toCustomerDetail(order, loadSettings());
    }

    public PrintOrder loadOwnedOrder(Long customerId, String orderCode) {
        return orderRepository.findByOrderCodeAndCustomerId(orderCode, customerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
    }

    public OrderDetailResponse toCustomerDetail(PrintOrder order, BusinessSettings settings) {
        boolean revealPickup = order.canRevealPickupDetails();
        List<OrderDocumentDto> docs = documentRepository.findByOrderIdOrderByIdAsc(order.getId()).stream()
                .map(d -> new OrderDocumentDto(
                        d.getId(),
                        d.getOriginalFilename(),
                        d.getContentType(),
                        d.getSizeBytes(),
                        d.getPageCount(),
                        d.getCreatedAt()
                ))
                .toList();
        List<OrderStatusHistoryDto> history = historyRepository.findByOrderIdOrderByCreatedAtAsc(order.getId()).stream()
                .map(h -> new OrderStatusHistoryDto(
                        h.getFromStatus(),
                        h.getToStatus(),
                        h.getNote(),
                        h.getActorRole(),
                        h.getCreatedAt()
                ))
                .toList();

        return new OrderDetailResponse(
                order.getOrderCode(),
                order.getOrderStatus(),
                order.getPaymentStatus(),
                order.getColorMode(),
                order.getPageSelection(),
                order.getCustomPageRange(),
                order.getCopies(),
                order.getPrintSides(),
                order.getDocumentCount(),
                order.getTotalSourcePages(),
                order.getSelectedPagesTotal(),
                order.getPrintedSides(),
                order.getEstimatedSheets(),
                order.getRatePerSide(),
                order.getSubtotal(),
                order.getMinimumOrderAdjustment(),
                order.getFinalTotal(),
                order.getCancelReason(),
                settings.getPublicPickupArea(),
                revealPickup ? settings.getPrivatePickupAddress() : null,
                revealPickup ? settings.getPrivatePickupInstructions() : null,
                settings.getBusinessHours(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                docs,
                history
        );
    }

    public void recordHistory(
            PrintOrder order,
            OrderStatus fromStatus,
            OrderStatus toStatus,
            String note,
            String actorRole,
            User actorUser
    ) {
        OrderStatusHistory event = new OrderStatusHistory();
        event.setOrder(order);
        event.setFromStatus(fromStatus);
        event.setToStatus(toStatus);
        event.setNote(note);
        event.setActorRole(actorRole);
        event.setActorUser(actorUser);
        historyRepository.save(event);
    }

    public BusinessSettings loadSettings() {
        return settingsRepository.findById(BusinessSettings.SINGLETON_ID)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Business settings not initialized."));
    }

    private void registerRollbackCleanup(String storageKey) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED) {
                        safeDeleteFile(storageKey, "upload rollback");
                    }
                }
            });
        }
    }

    private void registerPostCommitDelete(String storageKey) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    safeDeleteFile(storageKey, "post-commit delete");
                }
            });
        } else {
            safeDeleteFile(storageKey, "direct delete");
        }
    }

    private void safeDeleteFile(String storageKey, String reason) {
        try {
            fileStorageService.delete(storageKey);
        } catch (RuntimeException ex) {
            log.warn("Physical file cleanup failed ({}) for storageKey={}", reason, storageKey);
        }
    }

    private void ensureEditable(PrintOrder order) {
        if (order.getOrderStatus() != OrderStatus.AWAITING_PAYMENT) {
            throw new ApiException(HttpStatus.CONFLICT, "Documents cannot be modified after payment.");
        }
    }

    private void applyPriceSnapshot(PrintOrder order, PriceEstimateResponse price) {
        order.setDocumentCount(price.documentCount());
        order.setTotalSourcePages(price.totalSourcePages());
        order.setSelectedPagesTotal(price.selectedPagesTotal());
        order.setPrintedSides(price.printedSides());
        order.setEstimatedSheets(price.estimatedSheets());
        order.setRatePerSide(price.ratePerSide());
        order.setSubtotal(price.subtotal());
        order.setMinimumOrderAdjustment(price.minimumOrderAdjustment());
        order.setFinalTotal(price.finalTotal());
    }

    private String generateUniqueOrderCode() {
        String year = String.valueOf(Year.now().getValue());
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder suffix = new StringBuilder(6);
            for (int i = 0; i < 6; i++) {
                suffix.append(CODE_CHARS.charAt(SECURE_RANDOM.nextInt(CODE_CHARS.length())));
            }
            String candidate = "PT-" + year + "-" + suffix;
            if (orderRepository.findByOrderCode(candidate).isEmpty()) {
                return candidate;
            }
        }
        throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not generate unique order code.");
    }
}
