package com.printtogether.controller;

import com.printtogether.dto.PriceEstimateRequest;
import com.printtogether.dto.PriceEstimateResponse;
import com.printtogether.service.PricingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class PricingController {

    private final PricingService pricingService;

    public PricingController(PricingService pricingService) {
        this.pricingService = pricingService;
    }

    @PostMapping("/estimate")
    public ResponseEntity<PriceEstimateResponse> estimate(@Valid @RequestBody PriceEstimateRequest request) {
        return ResponseEntity.ok(pricingService.estimate(request));
    }
}
