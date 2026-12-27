package com.printtogether.service;

import com.printtogether.entity.OtpChallenge;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.exception.ApiException;
import com.printtogether.otp.OtpSender;
import com.printtogether.repository.OtpChallengeRepository;
import com.printtogether.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Field;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OtpServiceTest {

    private OtpChallengeRepository otpRepo;
    private UserRepository userRepo;
    private PasswordEncoder encoder;
    private AtomicReference<String> lastOtp;
    private AtomicInteger sendCount;
    private OtpService otpService;

    @BeforeEach
    void setUp() {
        otpRepo = mock(OtpChallengeRepository.class);
        userRepo = mock(UserRepository.class);
        encoder = new BCryptPasswordEncoder(4);
        lastOtp = new AtomicReference<>();
        sendCount = new AtomicInteger(0);
        OtpSender sender = (mobile, code) -> {
            lastOtp.set(code);
            sendCount.incrementAndGet();
        };
        otpService = new OtpService(otpRepo, userRepo, encoder, Optional.of(sender), 300, 30, 5);
    }

    @Test
    void requestsAndVerifiesNewCustomerOtpAndEnforcesSingleUse() {
        AtomicReference<OtpChallenge> saved = new AtomicReference<>();
        when(otpRepo.findTopByMobileOrderByCreatedAtDesc("+919845011223"))
                .thenAnswer(inv -> Optional.ofNullable(saved.get()));
        when(otpRepo.save(any(OtpChallenge.class))).thenAnswer(inv -> {
            OtpChallenge c = inv.getArgument(0);
            saved.set(c);
            return c;
        });
        when(userRepo.findByMobile("+919845011223")).thenReturn(Optional.empty());
        when(userRepo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        var response = otpService.requestOtp("9845011223");
        assertEquals("+919845011223", response.mobile());
        assertNotNull(lastOtp.get());

        User customer = otpService.verifyOtpAndGetOrCreateCustomer("9845011223", lastOtp.get());
        assertEquals(UserRole.CUSTOMER, customer.getRole());
        assertEquals("+919845011223", customer.getMobile());

        // Single-use enforcement: replay must fail
        assertThrows(ApiException.class, () ->
                otpService.verifyOtpAndGetOrCreateCustomer("9845011223", lastOtp.get()));
    }

    @Test
    void enforcesThirtySecondResendCooldown() throws Exception {
        OtpChallenge recent = new OtpChallenge();
        recent.setMobile("+919845011223");
        recent.setOtpHash(encoder.encode("123456"));
        recent.setExpiresAt(Instant.now().plusSeconds(300));
        setField(recent, "createdAt", Instant.now().minusSeconds(5));

        when(otpRepo.findTopByMobileOrderByCreatedAtDesc("+919845011223"))
                .thenReturn(Optional.of(recent));

        ApiException ex = assertThrows(ApiException.class, () -> otpService.requestOtp("9845011223"));
        assertEquals(429, ex.getStatus().value());
        assertEquals(0, sendCount.get());
    }

    @Test
    void locksOutAfterFiveInvalidVerificationAttempts() {
        OtpChallenge challenge = new OtpChallenge();
        challenge.setMobile("+919845011223");
        challenge.setOtpHash(encoder.encode("654321"));
        challenge.setExpiresAt(Instant.now().plusSeconds(300));
        when(otpRepo.findTopByMobileOrderByCreatedAtDesc("+919845011223"))
                .thenReturn(Optional.of(challenge));
        when(otpRepo.save(any(OtpChallenge.class))).thenAnswer(inv -> inv.getArgument(0));

        for (int i = 0; i < 5; i++) {
            ApiException bad = assertThrows(ApiException.class, () ->
                    otpService.verifyOtpAndGetOrCreateCustomer("9845011223", "111111"));
            assertEquals(400, bad.getStatus().value());
        }

        // 6th attempt must be rejected with 429 even if OTP is correct
        ApiException locked = assertThrows(ApiException.class, () ->
                otpService.verifyOtpAndGetOrCreateCustomer("9845011223", "654321"));
        assertEquals(429, locked.getStatus().value());
    }

    @Test
    void rejectsOperatorMobileBeforeSendingOtp() {
        User operator = new User();
        operator.setRole(UserRole.OPERATOR);
        operator.setMobile("+919876500100");
        operator.setActive(true);
        when(userRepo.findByMobile("+919876500100")).thenReturn(Optional.of(operator));

        ApiException ex = assertThrows(ApiException.class, () -> otpService.requestOtp("9876500100"));
        assertEquals(403, ex.getStatus().value());
        assertEquals(0, sendCount.get());
    }

    @Test
    void rejectsExpiredOtp() {
        OtpChallenge expired = new OtpChallenge();
        expired.setMobile("+919845011223");
        expired.setOtpHash(encoder.encode("123456"));
        expired.setExpiresAt(Instant.now().minusSeconds(10));
        when(otpRepo.findTopByMobileOrderByCreatedAtDesc("+919845011223"))
                .thenReturn(Optional.of(expired));

        assertThrows(ApiException.class, () ->
                otpService.verifyOtpAndGetOrCreateCustomer("9845011223", "123456"));
    }

    @Test
    void rejectsInvalidIndianMobileNumber() {
        assertThrows(ApiException.class, () -> otpService.normalizeIndianMobile("12345"));
        assertThrows(ApiException.class, () -> otpService.normalizeIndianMobile("5123456789"));
    }

    private void setField(Object target, String name, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(name);
        field.setAccessible(true);
        field.set(target, value);
    }
}
