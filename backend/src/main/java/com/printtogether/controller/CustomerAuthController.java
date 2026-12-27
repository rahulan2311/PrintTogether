package com.printtogether.controller;

import com.printtogether.dto.CustomerProfileDto;
import com.printtogether.dto.OtpRequestDto;
import com.printtogether.dto.OtpRequestResponse;
import com.printtogether.dto.OtpVerifyDto;
import com.printtogether.dto.UpdateCustomerProfileRequest;
import com.printtogether.entity.User;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.UserRepository;
import com.printtogether.security.AuthenticatedUser;
import com.printtogether.security.ClientIpResolver;
import com.printtogether.security.SessionAuthHelper;
import com.printtogether.service.OtpService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Workstream A: Customer mobile OTP authentication & profile endpoints.
 * Uses server-side HttpOnly sessions managed by Workstream B's SessionAuthHelper.
 */
@RestController
@RequestMapping("/api")
public class CustomerAuthController {

    private final OtpService otpService;
    private final UserRepository userRepository;
    private final SessionAuthHelper sessionAuthHelper;
    private final ClientIpResolver clientIpResolver;

    public CustomerAuthController(
            OtpService otpService,
            UserRepository userRepository,
            SessionAuthHelper sessionAuthHelper,
            ClientIpResolver clientIpResolver
    ) {
        this.otpService = otpService;
        this.userRepository = userRepository;
        this.sessionAuthHelper = sessionAuthHelper;
        this.clientIpResolver = clientIpResolver;
    }

    @PostMapping("/auth/otp/request")
    public ResponseEntity<OtpRequestResponse> requestOtp(
            @Valid @RequestBody OtpRequestDto request,
            HttpServletRequest httpRequest
    ) {
        String clientIp = clientIpResolver.resolve(httpRequest);
        return ResponseEntity.ok(otpService.requestOtp(request.mobile(), clientIp));
    }

    @PostMapping("/auth/otp/verify")
    public ResponseEntity<CustomerProfileDto> verifyOtp(
            @Valid @RequestBody OtpVerifyDto request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        User customer = otpService.verifyOtpAndGetOrCreateCustomer(request.mobile(), request.otp());
        sessionAuthHelper.establishSession(customer, httpRequest, httpResponse);
        return ResponseEntity.ok(toDto(customer));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        sessionAuthHelper.invalidateSession(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<CustomerProfileDto> getMe(@AuthenticationPrincipal AuthenticatedUser principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found."));
        return ResponseEntity.ok(toDto(user));
    }

    @PutMapping("/me")
    public ResponseEntity<CustomerProfileDto> updateMe(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Valid @RequestBody UpdateCustomerProfileRequest request
    ) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found."));
        user.setFullName(request.fullName().trim());
        user.setEmail((request.email() == null || request.email().isBlank()) ? null : request.email().trim());
        userRepository.save(user);
        return ResponseEntity.ok(toDto(user));
    }

    private CustomerProfileDto toDto(User user) {
        boolean complete = user.getFullName() != null && !user.getFullName().isBlank();
        return new CustomerProfileDto(
                user.getId(),
                user.getRole(),
                user.getFullName(),
                user.getMobile(),
                user.getEmail(),
                complete
        );
    }
}
