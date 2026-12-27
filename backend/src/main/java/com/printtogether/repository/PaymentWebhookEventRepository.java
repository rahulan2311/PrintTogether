package com.printtogether.repository;

import com.printtogether.entity.PaymentWebhookEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentWebhookEventRepository extends JpaRepository<PaymentWebhookEvent, Long> {
    boolean existsByProviderAndEventId(String provider, String eventId);
    Optional<PaymentWebhookEvent> findByProviderAndEventId(String provider, String eventId);
}
