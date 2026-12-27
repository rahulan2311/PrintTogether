package com.printtogether.service;

import com.printtogether.entity.PaymentWebhookEvent;
import com.printtogether.repository.PaymentWebhookEventRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Dedicated transaction-boundary bean for webhook event reservation and state transitions.
 * Kept separate from PaymentService so REQUIRES_NEW proxies apply cleanly and a unique-key
 * conflict never poisons the payment-processing transaction.
 */
@Component
public class WebhookEventTxHelper {

    public enum ReserveOutcome {
        RESERVED,
        ALREADY_PROCESSED,
        DUPLICATE_IN_FLIGHT
    }

    private final PaymentWebhookEventRepository webhookEventRepository;

    public WebhookEventTxHelper(PaymentWebhookEventRepository webhookEventRepository) {
        this.webhookEventRepository = webhookEventRepository;
    }

    /**
     * Attempts to reserve the webhook event in its own REQUIRES_NEW transaction.
     * - New event: inserts with RECEIVED and returns RESERVED.
     * - Existing PROCESSED event: returns ALREADY_PROCESSED.
     * - Existing RECEIVED event: returns DUPLICATE_IN_FLIGHT.
     * - Existing FAILED event: transitions back to RECEIVED for safe retry and returns RESERVED.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public ReserveOutcome tryReserve(String provider, String eventId, String eventType, String providerPaymentId) {
        var existingOpt = webhookEventRepository.findByProviderAndEventId(provider, eventId);
        if (existingOpt.isPresent()) {
            PaymentWebhookEvent existing = existingOpt.get();
            if (PaymentWebhookEvent.STATUS_PROCESSED.equals(existing.getStatus())) {
                return ReserveOutcome.ALREADY_PROCESSED;
            }
            if (PaymentWebhookEvent.STATUS_RECEIVED.equals(existing.getStatus())) {
                return ReserveOutcome.DUPLICATE_IN_FLIGHT;
            }
            // Previous attempt FAILED — safely reopen for retry
            existing.setStatus(PaymentWebhookEvent.STATUS_RECEIVED);
            existing.setLastError(null);
            existing.setProviderPaymentId(providerPaymentId);
            webhookEventRepository.saveAndFlush(existing);
            return ReserveOutcome.RESERVED;
        }

        PaymentWebhookEvent event = new PaymentWebhookEvent();
        event.setProvider(provider);
        event.setEventId(eventId);
        event.setEventType(eventType);
        event.setProviderPaymentId(providerPaymentId);
        event.setStatus(PaymentWebhookEvent.STATUS_RECEIVED);
        webhookEventRepository.saveAndFlush(event);
        return ReserveOutcome.RESERVED;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markProcessed(String provider, String eventId) {
        webhookEventRepository.findByProviderAndEventId(provider, eventId).ifPresent(event -> {
            event.setStatus(PaymentWebhookEvent.STATUS_PROCESSED);
            event.setLastError(null);
            webhookEventRepository.saveAndFlush(event);
        });
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markFailed(String provider, String eventId, String errorMessage) {
        webhookEventRepository.findByProviderAndEventId(provider, eventId).ifPresent(event -> {
            event.setStatus(PaymentWebhookEvent.STATUS_FAILED);
            String truncated = (errorMessage != null && errorMessage.length() > 490)
                    ? errorMessage.substring(0, 490)
                    : errorMessage;
            event.setLastError(truncated);
            webhookEventRepository.saveAndFlush(event);
        });
    }
}
