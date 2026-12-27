-- Wave 2.1 migration: add explicit processing state to payment_webhook_events
-- so failed webhook events remain recoverable for safe retries.
-- Written as separate ALTER TABLE statements for compatibility with both MySQL 8.4 and H2 (MODE=MySQL).

ALTER TABLE payment_webhook_events ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PROCESSED';
ALTER TABLE payment_webhook_events ADD COLUMN last_error VARCHAR(500) NULL;
ALTER TABLE payment_webhook_events ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
