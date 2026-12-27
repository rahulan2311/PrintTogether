package com.printtogether.service;

import com.printtogether.dto.OperatorCustomerDetailResponse;
import com.printtogether.dto.OperatorCustomerSummaryDto;
import com.printtogether.dto.OperatorDashboardResponse;
import com.printtogether.dto.OperatorOrderDetailResponse;
import com.printtogether.dto.OperatorReportsResponse;
import com.printtogether.dto.OperatorSettingsResponse;
import com.printtogether.dto.OrderDocumentDto;
import com.printtogether.dto.OrderStatusHistoryDto;
import com.printtogether.dto.OrderSummaryDto;
import com.printtogether.dto.PageResponse;
import com.printtogether.dto.UpdateBusinessSettingsRequest;
import com.printtogether.entity.BusinessSettings;
import com.printtogether.entity.ColorMode;
import com.printtogether.entity.OrderDocument;
import com.printtogether.entity.OrderStatus;
import com.printtogether.entity.Payment;
import com.printtogether.entity.PaymentStatus;
import com.printtogether.entity.PrintOrder;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.BusinessSettingsRepository;
import com.printtogether.repository.OrderDocumentRepository;
import com.printtogether.repository.OrderStatusHistoryRepository;
import com.printtogether.repository.PaymentRepository;
import com.printtogether.repository.PrintOrderRepository;
import com.printtogether.repository.UserRepository;
import com.printtogether.storage.FileStorageService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Workstream G: Operator workspace service.
 * Enforces strict order lifecycle state machine, keeps unpaid orders out of the
 * printing queue, and records the acting operator on every state change.
 */
@Service
public class OperatorOrderService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED_TRANSITIONS = Map.of(
            OrderStatus.PAID, Set.of(OrderStatus.PROCESSING),
            OrderStatus.PROCESSING, Set.of(OrderStatus.READY_FOR_PICKUP),
            OrderStatus.READY_FOR_PICKUP, Set.of(OrderStatus.COLLECTED)
    );

    public record DownloadableDocument(String filename, String contentType, InputStream stream) {
    }

    private final PrintOrderRepository orderRepository;
    private final OrderDocumentRepository documentRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final BusinessSettingsRepository settingsRepository;
    private final OrderService orderService;
    private final FileStorageService fileStorageService;

    public OperatorOrderService(
            PrintOrderRepository orderRepository,
            OrderDocumentRepository documentRepository,
            OrderStatusHistoryRepository historyRepository,
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            BusinessSettingsRepository settingsRepository,
            OrderService orderService,
            FileStorageService fileStorageService
    ) {
        this.orderRepository = orderRepository;
        this.documentRepository = documentRepository;
        this.historyRepository = historyRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.settingsRepository = settingsRepository;
        this.orderService = orderService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public OperatorDashboardResponse getDashboard() {
        List<PrintOrder> all = orderRepository.findAllByOrderByCreatedAtDesc();
        LocalDate today = LocalDate.now(IST);

        long todaysOrders = all.stream()
                .filter(o -> o.getCreatedAt().atZone(IST).toLocalDate().equals(today))
                .count();
        long awaitingProcessing = all.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.PAID && o.getPaymentStatus() == PaymentStatus.VERIFIED)
                .count();
        long processing = all.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.PROCESSING)
                .count();
        long readyForPickup = all.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.READY_FOR_PICKUP)
                .count();
        BigDecimal todaysVerifiedRevenue = all.stream()
                .filter(o -> o.getCreatedAt().atZone(IST).toLocalDate().equals(today))
                .filter(o -> o.getPaymentStatus() == PaymentStatus.VERIFIED)
                .map(PrintOrder::getFinalTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        long totalCustomers = userRepository.findByRoleOrderByCreatedAtDesc(UserRole.CUSTOMER).size();

        return new OperatorDashboardResponse(
                todaysOrders,
                awaitingProcessing,
                processing,
                readyForPickup,
                todaysVerifiedRevenue,
                totalCustomers
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<OperatorOrderDetailResponse> listOrders(
            String query,
            OrderStatus status,
            PaymentStatus paymentStatus,
            LocalDate date,
            boolean includeUnpaid,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(100, size));
        String q = query == null ? "" : query.trim().toLowerCase();

        Specification<PrintOrder> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (!includeUnpaid && status != OrderStatus.AWAITING_PAYMENT) {
                predicates.add(cb.equal(root.get("paymentStatus"), PaymentStatus.VERIFIED));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("orderStatus"), status));
            }
            if (paymentStatus != null) {
                predicates.add(cb.equal(root.get("paymentStatus"), paymentStatus));
            }
            if (date != null) {
                Instant start = date.atStartOfDay(IST).toInstant();
                Instant end = date.plusDays(1).atStartOfDay(IST).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), start));
                predicates.add(cb.lessThan(root.get("createdAt"), end));
            }
            if (!q.isEmpty()) {
                String pattern = "%" + q + "%";
                var customerJoin = root.join("customer");
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("orderCode")), pattern),
                        cb.like(cb.lower(cb.coalesce(customerJoin.get("fullName"), "")), pattern),
                        cb.like(cb.lower(customerJoin.get("mobile")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<PrintOrder> result = orderRepository.findAll(
                spec,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        List<OperatorOrderDetailResponse> content = result.getContent().stream()
                .map(this::toOperatorDetail)
                .toList();

        return new PageResponse<>(
                content,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public OperatorOrderDetailResponse getOrderDetail(String orderCode) {
        PrintOrder order = loadOrder(orderCode);
        return toOperatorDetail(order);
    }

    @Transactional
    public OperatorOrderDetailResponse transitionStatus(
            Long operatorId,
            String orderCode,
            OrderStatus targetStatus,
            String note
    ) {
        PrintOrder order = loadOrder(orderCode);
        OrderStatus current = order.getOrderStatus();

        if (order.getPaymentStatus() != PaymentStatus.VERIFIED) {
            throw new ApiException(HttpStatus.CONFLICT, "Unpaid orders cannot enter the printing workflow.");
        }

        Set<OrderStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(current, Set.of());
        if (!allowed.contains(targetStatus)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Invalid status transition from " + current + " to " + targetStatus + "."
            );
        }

        User operator = loadOperator(operatorId);
        order.setOrderStatus(targetStatus);
        orderRepository.save(order);

        String auditNote = (note != null && !note.isBlank())
                ? note.trim()
                : "Status updated from " + current + " to " + targetStatus + ".";
        orderService.recordHistory(order, current, targetStatus, auditNote, "OPERATOR", operator);

        return toOperatorDetail(order);
    }

    @Transactional
    public OperatorOrderDetailResponse cancelOrder(Long operatorId, String orderCode, String reason) {
        PrintOrder order = loadOrder(orderCode);
        OrderStatus current = order.getOrderStatus();
        if (current == OrderStatus.COLLECTED || current == OrderStatus.CANCELLED || current == OrderStatus.REFUND_PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "Order cannot be cancelled in status " + current + ".");
        }

        User operator = loadOperator(operatorId);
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
        orderService.recordHistory(order, current, next, "Cancelled by operator: " + reason.trim(), "OPERATOR", operator);

        return toOperatorDetail(order);
    }

    @Transactional(readOnly = true)
    public DownloadableDocument downloadDocument(String orderCode, Long docId) {
        PrintOrder order = loadOrder(orderCode);
        OrderDocument doc = documentRepository.findById(docId)
                .filter(d -> d.getOrder().getId().equals(order.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document not found in this order."));

        InputStream stream = fileStorageService.load(doc.getStorageKey());
        return new DownloadableDocument(doc.getOriginalFilename(), doc.getContentType(), stream);
    }

    @Transactional(readOnly = true)
    public List<OperatorCustomerSummaryDto> listCustomers(String query) {
        String q = query == null ? "" : query.trim().toLowerCase();
        return userRepository.findByRoleOrderByCreatedAtDesc(UserRole.CUSTOMER).stream()
                .filter(c -> q.isEmpty()
                        || (c.getFullName() != null && c.getFullName().toLowerCase().contains(q))
                        || c.getMobile().toLowerCase().contains(q))
                .map(c -> {
                    List<PrintOrder> customerOrders = orderRepository.findByCustomerIdOrderByCreatedAtDesc(c.getId());
                    BigDecimal spent = customerOrders.stream()
                            .filter(o -> o.getPaymentStatus() == PaymentStatus.VERIFIED)
                            .map(PrintOrder::getFinalTotal)
                            .reduce(BigDecimal.ZERO, BigDecimal::add)
                            .setScale(2, RoundingMode.HALF_UP);
                    return new OperatorCustomerSummaryDto(
                            c.getId(),
                            c.getFullName(),
                            c.getMobile(),
                            c.getEmail(),
                            customerOrders.size(),
                            spent,
                            c.getCreatedAt()
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public OperatorCustomerDetailResponse getCustomerDetail(Long customerId) {
        User customer = userRepository.findById(customerId)
                .filter(u -> u.getRole() == UserRole.CUSTOMER)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found."));
        List<OrderSummaryDto> orders = orderService.listCustomerOrders(customerId);
        BigDecimal spent = orders.stream()
                .filter(o -> o.paymentStatus() == PaymentStatus.VERIFIED)
                .map(OrderSummaryDto::finalTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        return new OperatorCustomerDetailResponse(
                customer.getId(),
                customer.getFullName(),
                customer.getMobile(),
                customer.getEmail(),
                orders.size(),
                spent,
                customer.getCreatedAt(),
                orders
        );
    }

    @Transactional(readOnly = true)
    public OperatorReportsResponse getReports() {
        List<PrintOrder> all = orderRepository.findAllByOrderByCreatedAtDesc();
        LocalDate today = LocalDate.now(IST);
        LocalDate weekAgo = today.minusDays(6);
        LocalDate monthAgo = today.minusDays(29);

        List<PrintOrder> verified = all.stream()
                .filter(o -> o.getPaymentStatus() == PaymentStatus.VERIFIED)
                .toList();

        BigDecimal daily = sumRevenueSince(verified, today);
        BigDecimal weekly = sumRevenueSince(verified, weekAgo);
        BigDecimal monthly = sumRevenueSince(verified, monthAgo);

        long bwOrders = verified.stream().filter(o -> o.getColorMode() == ColorMode.BW).count();
        long colorOrders = verified.stream().filter(o -> o.getColorMode() == ColorMode.COLOR).count();
        BigDecimal totalVerified = verified.stream()
                .map(PrintOrder::getFinalTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal avgOrder = verified.isEmpty()
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : totalVerified.divide(BigDecimal.valueOf(verified.size()), 2, RoundingMode.HALF_UP);

        return new OperatorReportsResponse(
                daily,
                weekly,
                monthly,
                all.size(),
                verified.size(),
                bwOrders,
                colorOrders,
                avgOrder
        );
    }

    @Transactional(readOnly = true)
    public OperatorSettingsResponse getSettings() {
        return toSettingsResponse(orderService.loadSettings());
    }

    @Transactional
    public OperatorSettingsResponse updateSettings(UpdateBusinessSettingsRequest request) {
        BusinessSettings settings = orderService.loadSettings();
        settings.setPublicPickupArea(request.publicPickupArea().trim());
        settings.setPrivatePickupAddress(request.privatePickupAddress().trim());
        settings.setPrivatePickupInstructions(request.privatePickupInstructions().trim());
        settings.setBusinessHours(request.businessHours().trim());
        settings.setSupportPhone(blankToNull(request.supportPhone()));
        settings.setWhatsappNumber(blankToNull(request.whatsappNumber()));
        settings.setBwRatePerSide(request.bwRatePerSide().setScale(2, RoundingMode.HALF_UP));
        settings.setColorRatePerSide(request.colorRatePerSide().setScale(2, RoundingMode.HALF_UP));
        settings.setMinimumOrderAmount(request.minimumOrderAmount().setScale(2, RoundingMode.HALF_UP));
        settings.setAcceptingOrders(request.acceptingOrders());
        settings = settingsRepository.save(settings);
        return toSettingsResponse(settings);
    }

    private PrintOrder loadOrder(String orderCode) {
        return orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
    }

    private User loadOperator(Long operatorId) {
        return userRepository.findById(operatorId)
                .filter(u -> u.getRole() == UserRole.OPERATOR)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Operator account not found."));
    }

    private BigDecimal sumRevenueSince(List<PrintOrder> verified, LocalDate startDate) {
        Instant startInstant = startDate.atStartOfDay(IST).toInstant();
        return verified.stream()
                .filter(o -> !o.getCreatedAt().isBefore(startInstant))
                .map(PrintOrder::getFinalTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private OperatorOrderDetailResponse toOperatorDetail(PrintOrder order) {
        Payment latestPayment = paymentRepository.findByOrderIdOrderByCreatedAtDesc(order.getId())
                .stream().findFirst().orElse(null);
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

        return new OperatorOrderDetailResponse(
                order.getOrderCode(),
                order.getCustomer().getId(),
                order.getCustomer().getFullName(),
                order.getCustomer().getMobile(),
                order.getOrderStatus(),
                order.getPaymentStatus(),
                latestPayment != null ? latestPayment.getProvider() : null,
                latestPayment != null ? latestPayment.getPaymentMethod() : null,
                latestPayment != null ? latestPayment.getProviderPaymentId() : null,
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
                order.getCreatedAt(),
                order.getUpdatedAt(),
                docs,
                history
        );
    }

    private OperatorSettingsResponse toSettingsResponse(BusinessSettings s) {
        return new OperatorSettingsResponse(
                s.getBusinessName(),
                s.getPublicPickupArea(),
                s.getPrivatePickupAddress(),
                s.getPrivatePickupInstructions(),
                s.getBusinessHours(),
                s.getSupportPhone(),
                s.getWhatsappNumber(),
                s.getBwRatePerSide(),
                s.getColorRatePerSide(),
                s.getMinimumOrderAmount(),
                s.isAcceptingOrders(),
                s.getUpdatedAt()
        );
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
