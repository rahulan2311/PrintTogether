-- Wave 2 migration: concurrency-safe Razorpay webhook event idempotency table
-- and unique constraint on non-null provider_payment_id.
-- Compatible with MySQL 8.4 and H2 (MODE=MySQL).

CREATE TABLE payment_webhook_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    provider VARCHAR(30) NOT NULL,
    event_id VARCHAR(120) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    provider_payment_id VARCHAR(120),
    processed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_webhook_provider_event UNIQUE (provider, event_id)
);

CREATE INDEX idx_webhook_events_payment_id ON payment_webhook_events (provider_payment_id);

CREATE UNIQUE INDEX uk_payments_provider_payment_id ON payments (provider_payment_id);
