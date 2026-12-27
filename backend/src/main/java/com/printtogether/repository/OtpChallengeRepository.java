package com.printtogether.repository;

import com.printtogether.entity.OtpChallenge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface OtpChallengeRepository extends JpaRepository<OtpChallenge, Long> {
    Optional<OtpChallenge> findTopByMobileOrderByCreatedAtDesc(String mobile);
}
