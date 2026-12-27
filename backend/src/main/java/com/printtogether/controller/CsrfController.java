package com.printtogether.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Ensures the XSRF-TOKEN cookie is issued for SPA clients before state-changing requests.
 */
@RestController
@RequestMapping("/api")
public class CsrfController {

    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(HttpServletRequest request, HttpServletResponse response) {
        CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        if (token != null) {
            // Materialize the deferred CSRF token so CookieCsrfTokenRepository emits XSRF-TOKEN cookie
            token.getToken();
            response.setHeader("X-CSRF-HEADER", token.getHeaderName());
        }
        return ResponseEntity.noContent().build();
    }
}
