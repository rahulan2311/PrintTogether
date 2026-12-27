package com.printtogether.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "print_orders")
public class PrintOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_code", nullable = false, unique = true, length = 32)
    private String orderCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_status", nullable = false, length = 30)
    private OrderStatus orderStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 30)
    private PaymentStatus paymentStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "color_mode", nullable = false, length = 10)
    private ColorMode colorMode;

    @Enumerated(EnumType.STRING)
    @Column(name = "page_selection", nullable = false, length = 10)
    private PageSelection pageSelection;

    @Column(name = "custom_page_range", length = 100)
    private String customPageRange;

    @Column(nullable = false)
    private int copies;

    @Enumerated(EnumType.STRING)
    @Column(name = "print_sides", nullable = false, length = 10)
    private PrintSides printSides;

    @Column(name = "document_count", nullable = false)
    private int documentCount;

    @Column(name = "total_source_pages", nullable = false)
    private int totalSourcePages;

    @Column(name = "selected_pages_total", nullable = false)
    private int selectedPagesTotal;

    @Column(name = "printed_sides", nullable = false)
    private int printedSides;

    @Column(name = "estimated_sheets", nullable = false)
    private int estimatedSheets;

    @Column(name = "rate_per_side", nullable = false, precision = 10, scale = 2)
    private BigDecimal ratePerSide;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "minimum_order_adjustment", nullable = false, precision = 10, scale = 2)
    private BigDecimal minimumOrderAdjustment = BigDecimal.ZERO;

    @Column(name = "final_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal finalTotal;

    @Column(name = "cancel_reason", columnDefinition = "TEXT")
    private String cancelReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderDocument> documents = new ArrayList<>();

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    /**
     * Privacy guard: pickup details may only be revealed for confirmed paid orders
     * that have not been cancelled or moved to refund pending.
     */
    public boolean canRevealPickupDetails() {
        return paymentStatus == PaymentStatus.VERIFIED
                && orderStatus != OrderStatus.AWAITING_PAYMENT
                && orderStatus != OrderStatus.CANCELLED
                && orderStatus != OrderStatus.REFUND_PENDING;
    }

    public Long getId() { return id; }
    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }
    public User getCustomer() { return customer; }
    public void setCustomer(User customer) { this.customer = customer; }
    public OrderStatus getOrderStatus() { return orderStatus; }
    public void setOrderStatus(OrderStatus orderStatus) { this.orderStatus = orderStatus; }
    public PaymentStatus getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(PaymentStatus paymentStatus) { this.paymentStatus = paymentStatus; }
    public ColorMode getColorMode() { return colorMode; }
    public void setColorMode(ColorMode colorMode) { this.colorMode = colorMode; }
    public PageSelection getPageSelection() { return pageSelection; }
    public void setPageSelection(PageSelection pageSelection) { this.pageSelection = pageSelection; }
    public String getCustomPageRange() { return customPageRange; }
    public void setCustomPageRange(String customPageRange) { this.customPageRange = customPageRange; }
    public int getCopies() { return copies; }
    public void setCopies(int copies) { this.copies = copies; }
    public PrintSides getPrintSides() { return printSides; }
    public void setPrintSides(PrintSides printSides) { this.printSides = printSides; }
    public int getDocumentCount() { return documentCount; }
    public void setDocumentCount(int documentCount) { this.documentCount = documentCount; }
    public int getTotalSourcePages() { return totalSourcePages; }
    public void setTotalSourcePages(int totalSourcePages) { this.totalSourcePages = totalSourcePages; }
    public int getSelectedPagesTotal() { return selectedPagesTotal; }
    public void setSelectedPagesTotal(int selectedPagesTotal) { this.selectedPagesTotal = selectedPagesTotal; }
    public int getPrintedSides() { return printedSides; }
    public void setPrintedSides(int printedSides) { this.printedSides = printedSides; }
    public int getEstimatedSheets() { return estimatedSheets; }
    public void setEstimatedSheets(int estimatedSheets) { this.estimatedSheets = estimatedSheets; }
    public BigDecimal getRatePerSide() { return ratePerSide; }
    public void setRatePerSide(BigDecimal ratePerSide) { this.ratePerSide = ratePerSide; }
    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }
    public BigDecimal getMinimumOrderAdjustment() { return minimumOrderAdjustment; }
    public void setMinimumOrderAdjustment(BigDecimal minimumOrderAdjustment) { this.minimumOrderAdjustment = minimumOrderAdjustment; }
    public BigDecimal getFinalTotal() { return finalTotal; }
    public void setFinalTotal(BigDecimal finalTotal) { this.finalTotal = finalTotal; }
    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public List<OrderDocument> getDocuments() { return documents; }
}
