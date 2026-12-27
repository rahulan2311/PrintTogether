package com.printtogether.controller;

import com.printtogether.dto.OperatorLoginRequest;
import com.printtogether.dto.OperatorProfileDto;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.exception.ApiException;
import com.printtogether.repository.UserRepository;
import com.printtogether.security.AuthenticatedUser;
import com.printtogether.security.SessionAuthHelper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Workstream B: Separate operator authentication (BCrypt + HttpOnly PT_SESSION).
 * No public operator registration exists.
 */
@RestController
@RequestMapping("/api/operator")
public class OperatorAuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionAuthHelper sessionAuthHelper;

    public OperatorAuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            SessionAuthHelper sessionAuthHelper
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.sessionAuthHelper = sessionAuthHelper;
    }

    @PostMapping("/auth/login")
    public ResponseEntity<OperatorProfileDto> login(
            @Valid @RequestBody OperatorLoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String normalized = normalizeMobileIfNumeric(request.identifier());
        User user = userRepository.findByMobile(normalized)
                .filter(u -> u.getRole() == UserRole.OPERATOR && u.isActive())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid operator credentials."));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid operator credentials.");
        }

        AuthenticatedUser principal = sessionAuthHelper.establishSession(user, httpRequest, httpResponse);
        return ResponseEntity.ok(new OperatorProfileDto(
                principal.userId(),
                principal.role(),
                principal.fullName(),
                principal.mobile()
        ));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        sessionAuthHelper.invalidateSession(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<OperatorProfileDto> me(@AuthenticationPrincipal AuthenticatedUser principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        return ResponseEntity.ok(new OperatorProfileDto(
                principal.userId(),
                principal.role(),
                principal.fullName(),
                principal.mobile()
        ));
    }

    private String normalizeMobileIfNumeric(String raw) {
        String trimmed = raw.trim();
        String digits = trimmed.replaceAll("\\D", "");
        if (digits.length() == 10) {
            return "+91" + digits;
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            return "+" + digits;
        }
        return trimmed;
    }
}
