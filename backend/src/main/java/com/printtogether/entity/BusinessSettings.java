package com.printtogether.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Single-row configuration table for PrintTogether Version 1.0.
 * Private residential pickup details must NEVER be returned from public API endpoints.
 */
@Entity
@Table(name = "business_settings")
public class BusinessSettings {

    public static final Long SINGLETON_ID = 1L;

    @Id
    private Long id = SINGLETON_ID;

    @Column(name = "business_name", nullable = false, length = 100)
    private String businessName;

    @Column(name = "public_pickup_area", nullable = false, length = 200)
    private String publicPickupArea;

    @Column(name = "private_pickup_address", nullable = false, columnDefinition = "TEXT")
    private String privatePickupAddress;

    @Column(name = "private_pickup_instructions", nullable = false, columnDefinition = "TEXT")
    private String privatePickupInstructions;

    @Column(name = "business_hours", nullable = false, length = 120)
    private String businessHours;

    @Column(name = "support_phone", length = 30)
    private String supportPhone;

    @Column(name = "whatsapp_number", length = 30)
    private String whatsappNumber;

    @Column(name = "bw_rate_per_side", nullable = false, precision = 10, scale = 2)
    private BigDecimal bwRatePerSide;

    @Column(name = "color_rate_per_side", nullable = false, precision = 10, scale = 2)
    private BigDecimal colorRatePerSide;

    @Column(name = "minimum_order_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal minimumOrderAmount;

    @Column(name = "accepting_orders", nullable = false)
    private boolean acceptingOrders = true;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }
    public String getPublicPickupArea() { return publicPickupArea; }
    public void setPublicPickupArea(String publicPickupArea) { this.publicPickupArea = publicPickupArea; }
    public String getPrivatePickupAddress() { return privatePickupAddress; }
    public void setPrivatePickupAddress(String privatePickupAddress) { this.privatePickupAddress = privatePickupAddress; }
    public String getPrivatePickupInstructions() { return privatePickupInstructions; }
    public void setPrivatePickupInstructions(String privatePickupInstructions) { this.privatePickupInstructions = privatePickupInstructions; }
    public String getBusinessHours() { return businessHours; }
    public void setBusinessHours(String businessHours) { this.businessHours = businessHours; }
    public String getSupportPhone() { return supportPhone; }
    public void setSupportPhone(String supportPhone) { this.supportPhone = supportPhone; }
    public String getWhatsappNumber() { return whatsappNumber; }
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }
    public BigDecimal getBwRatePerSide() { return bwRatePerSide; }
    public void setBwRatePerSide(BigDecimal bwRatePerSide) { this.bwRatePerSide = bwRatePerSide; }
    public BigDecimal getColorRatePerSide() { return colorRatePerSide; }
    public void setColorRatePerSide(BigDecimal colorRatePerSide) { this.colorRatePerSide = colorRatePerSide; }
    public BigDecimal getMinimumOrderAmount() { return minimumOrderAmount; }
    public void setMinimumOrderAmount(BigDecimal minimumOrderAmount) { this.minimumOrderAmount = minimumOrderAmount; }
    public boolean isAcceptingOrders() { return acceptingOrders; }
    public void setAcceptingOrders(boolean acceptingOrders) { this.acceptingOrders = acceptingOrders; }
    public Instant getUpdatedAt() { return updatedAt; }
}
