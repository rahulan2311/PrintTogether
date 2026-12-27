package com.printtogether.repository;

import com.printtogether.entity.OtpRateEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;

public interface OtpRateEventRepository extends JpaRepository<OtpRateEvent, Long> {
    long countByMobileAndCreatedAtAfter(String mobile, Instant after);

    long countByClientIpAndCreatedAtAfter(String clientIp, Instant after);

    long deleteByCreatedAtBefore(Instant before);
}
