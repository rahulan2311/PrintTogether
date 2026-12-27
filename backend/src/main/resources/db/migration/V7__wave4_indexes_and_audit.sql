-- PrintTogether Wave 4 Stages B, C, F:
-- - Document soft-purge timestamp for safe retention auditing
-- - Operator query & orphan-detection indexes
-- - Audit logs table for operator actions and retention cleanup

ALTER TABLE order_documents
    ADD COLUMN deleted_at TIMESTAMP NULL;

CREATE INDEX idx_order_documents_storage_key ON order_documents (storage_key);
CREATE INDEX idx_print_orders_created_at ON print_orders (created_at);
CREATE INDEX idx_print_orders_status_payment_created ON print_orders (order_status, payment_status, created_at);

CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_type VARCHAR(60) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    actor_user_id BIGINT NULL,
    target_type VARCHAR(40) NOT NULL,
    target_id VARCHAR(120) NULL,
    detail TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_event_created ON audit_logs (event_type, created_at);
CREATE INDEX idx_audit_logs_target ON audit_logs (target_type, target_id);
