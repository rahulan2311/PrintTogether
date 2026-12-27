package com.printtogether.controller;

import com.printtogether.dto.PublicBusinessInfoResponse;
import com.printtogether.entity.BusinessSettings;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.BusinessSettingsRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicInfoController {

    private final BusinessSettingsRepository settingsRepository;

    public PublicInfoController(BusinessSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    /**
     * Returns public business metadata only.
     * Private residential pickup address and instructions are NEVER exposed here.
     */
    @GetMapping("/info")
    public ResponseEntity<PublicBusinessInfoResponse> getPublicInfo() {
        BusinessSettings settings = settingsRepository.findById(BusinessSettings.SINGLETON_ID)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business settings not initialized"));

        return ResponseEntity.ok(new PublicBusinessInfoResponse(
                settings.getBusinessName(),
                settings.getPublicPickupArea(),
                settings.getBusinessHours(),
                settings.getBwRatePerSide(),
                settings.getColorRatePerSide(),
                settings.getMinimumOrderAmount(),
                settings.isAcceptingOrders()
        ));
    }
}
