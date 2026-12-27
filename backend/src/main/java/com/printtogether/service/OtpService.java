package com.printtogether.service;

import com.printtogether.dto.OtpRequestResponse;
import com.printtogether.entity.OtpChallenge;
import com.printtogether.entity.OtpRateEvent;
import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.exception.ApiException;
import com.printtogether.otp.OtpSender;
import com.printtogether.repository.OtpChallengeRepository;
import com.printtogether.repository.OtpRateEventRepository;
import com.printtogether.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Workstream A + Wave 4 Stage A: Customer mobile OTP lifecycle with persistent rate limiting.
 * - 6-digit SecureRandom OTP, BCrypt-hashed in DB
 * - 5-minute expiry (configurable)
 * - 30-second resend cooldown (configurable)
 * - Per-IP sliding-window limit (configurable, default 10 / 15 min)
 * - Per-mobile hourly limit (configurable, default 5 / hr)
 * - Per-mobile daily limit (configurable, default 10 / 24 hr)
 * - Single-use enforcement via consumed_at
 * - Max verification attempt lockout (5 attempts)
 */
@Service
public class OtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final OtpChallengeRepository otpChallengeRepository;
    private final OtpRateEventRepository otpRateEventRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Optional<OtpSender> otpSender;
    private final int expirySeconds;
    private final int resendCooldownSeconds;
    private final int maxAttempts;
    private final int maxPerIpPerWindow;
    private final int ipWindowSeconds;
    private final int maxPerMobilePerHour;
    private final int maxPerMobilePerDay;

    @Autowired
    public OtpService(
            OtpChallengeRepository otpChallengeRepository,
            OtpRateEventRepository otpRateEventRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            Optional<OtpSender> otpSender,
            @Value("${app.otp.expiry-seconds:300}") int expirySeconds,
            @Value("${app.otp.resend-cooldown-seconds:30}") int resendCooldownSeconds,
            @Value("${app.otp.max-attempts:5}") int maxAttempts,
            @Value("${app.otp.rate-limit.per-ip-max:10}") int maxPerIpPerWindow,
            @Value("${app.otp.rate-limit.per-ip-window-seconds:900}") int ipWindowSeconds,
            @Value("${app.otp.rate-limit.per-mobile-hourly-max:5}") int maxPerMobilePerHour,
            @Value("${app.otp.rate-limit.per-mobile-daily-max:10}") int maxPerMobilePerDay
    ) {
        this.otpChallengeRepository = otpChallengeRepository;
        this.otpRateEventRepository = otpRateEventRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.otpSender = otpSender;
        this.expirySeconds = expirySeconds;
        this.resendCooldownSeconds = resendCooldownSeconds;
        this.maxAttempts = maxAttempts;
        this.maxPerIpPerWindow = maxPerIpPerWindow;
        this.ipWindowSeconds = ipWindowSeconds;
        this.maxPerMobilePerHour = maxPerMobilePerHour;
        this.maxPerMobilePerDay = maxPerMobilePerDay;
    }

    /**
     * Backward-compatible constructor for unit tests that do not configure rate-limit repository.
     */
    public OtpService(
            OtpChallengeRepository otpChallengeRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            Optional<OtpSender> otpSender,
            int expirySeconds,
            int resendCooldownSeconds,
            int maxAttempts
    ) {
        this(otpChallengeRepository, null, userRepository, passwordEncoder, otpSender,
                expirySeconds, resendCooldownSeconds, maxAttempts, 10, 900, 5, 10);
    }

    @Transactional
    public OtpRequestResponse requestOtp(String rawMobile) {
        return requestOtp(rawMobile, "local");
    }

    @Transactional
    public OtpRequestResponse requestOtp(String rawMobile, String clientIp) {
        String mobile = normalizeIndianMobile(rawMobile);
        String safeIp = (clientIp == null || clientIp.isBlank()) ? "unknown" : clientIp.trim();
        Instant now = Instant.now();

        userRepository.findByMobile(mobile).ifPresent(existing -> {
            if (existing.getRole() != UserRole.CUSTOMER) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Use operator login for operator accounts.");
            }
            if (!existing.isActive()) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Account is inactive.");
            }
        });

        otpChallengeRepository.findTopByMobileOrderByCreatedAtDesc(mobile).ifPresent(latest -> {
            if (latest.getConsumedAt() == null) {
                Duration elapsed = Duration.between(latest.getCreatedAt(), now);
                if (elapsed.getSeconds() < resendCooldownSeconds) {
                    long wait = resendCooldownSeconds - elapsed.getSeconds();
                    throw new ApiException(
                            HttpStatus.TOO_MANY_REQUESTS,
                            "Please wait " + wait + " seconds before requesting another OTP."
                    );
                }
            }
        });

        if (otpRateEventRepository != null) {
            long ipCount = otpRateEventRepository.countByClientIpAndCreatedAtAfter(
                    safeIp, now.minusSeconds(ipWindowSeconds));
            if (ipCount >= maxPerIpPerWindow) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Too many OTP requests from this network. Please try again later."
                );
            }

            long hourlyCount = otpRateEventRepository.countByMobileAndCreatedAtAfter(
                    mobile, now.minus(Duration.ofHours(1)));
            if (hourlyCount >= maxPerMobilePerHour) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Hourly OTP request limit reached for this mobile number. Please try again later."
                );
            }

            long dailyCount = otpRateEventRepository.countByMobileAndCreatedAtAfter(
                    mobile, now.minus(Duration.ofHours(24)));
            if (dailyCount >= maxPerMobilePerDay) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Daily OTP request limit reached for this mobile number. Please try again tomorrow."
                );
            }
        }

        String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        OtpChallenge challenge = new OtpChallenge();
        challenge.setMobile(mobile);
        challenge.setOtpHash(passwordEncoder.encode(code));
        challenge.setExpiresAt(now.plusSeconds(expirySeconds));
        challenge.setAttemptCount(0);
        otpChallengeRepository.save(challenge);

        if (otpRateEventRepository != null) {
            OtpRateEvent rateEvent = new OtpRateEvent();
            rateEvent.setMobile(mobile);
            rateEvent.setClientIp(safeIp);
            rateEvent.setCreatedAt(now);
            otpRateEventRepository.save(rateEvent);
        }

        OtpSender sender = otpSender.orElseThrow(() -> new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "SMS OTP provider is not configured."
        ));
        sender.sendOtp(mobile, code);

        return new OtpRequestResponse(mobile, expirySeconds, resendCooldownSeconds, "OTP sent.");
    }

    @Transactional
    public User verifyOtpAndGetOrCreateCustomer(String rawMobile, String otpCode) {
        String mobile = normalizeIndianMobile(rawMobile);
        Instant now = Instant.now();

        OtpChallenge challenge = otpChallengeRepository.findTopByMobileOrderByCreatedAtDesc(mobile)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "No OTP found for this mobile number."));

        if (challenge.getConsumedAt() != null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "OTP has already been used. Please request a new OTP.");
        }
        if (challenge.getExpiresAt().isBefore(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "OTP has expired. Please request a new OTP.");
        }
        if (challenge.getAttemptCount() >= maxAttempts) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many invalid attempts. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(otpCode, challenge.getOtpHash())) {
            challenge.setAttemptCount(challenge.getAttemptCount() + 1);
            otpChallengeRepository.save(challenge);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid OTP code.");
        }

        challenge.setConsumedAt(now);
        otpChallengeRepository.save(challenge);

        return userRepository.findByMobile(mobile)
                .map(existing -> {
                    if (existing.getRole() != UserRole.CUSTOMER) {
                        throw new ApiException(HttpStatus.FORBIDDEN, "Use operator login for operator accounts.");
                    }
                    if (!existing.isActive()) {
                        throw new ApiException(HttpStatus.FORBIDDEN, "Account is inactive.");
                    }
                    return existing;
                })
                .orElseGet(() -> {
                    User customer = new User();
                    customer.setRole(UserRole.CUSTOMER);
                    customer.setMobile(mobile);
                    customer.setActive(true);
                    return userRepository.save(customer);
                });
    }

    public String normalizeIndianMobile(String rawMobile) {
        if (rawMobile == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mobile number is required.");
        }
        String digits = rawMobile.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        if (!digits.matches("[6-9]\\d{9}")) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid 10-digit Indian mobile number starting with 6-9."
            );
        }
        return "+91" + digits;
    }
}
