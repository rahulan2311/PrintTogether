-- PrintTogether Phase 3.1 core relational schema.
-- Written in portable SQL compatible with MySQL 8.4 and H2 (MODE=MySQL).

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    role VARCHAR(20) NOT NULL,
    full_name VARCHAR(120),
    mobile VARCHAR(20) NOT NULL,
    email VARCHAR(160),
    password_hash VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_mobile UNIQUE (mobile)
);

CREATE TABLE otp_challenges (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    mobile VARCHAR(20) NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    consumed_at TIMESTAMP NULL,
    attempt_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_otp_challenges_mobile_expires ON otp_challenges (mobile, expires_at);

CREATE TABLE business_settings (
    id BIGINT PRIMARY KEY,
    business_name VARCHAR(100) NOT NULL,
    public_pickup_area VARCHAR(200) NOT NULL,
    private_pickup_address TEXT NOT NULL,
    private_pickup_instructions TEXT NOT NULL,
    business_hours VARCHAR(120) NOT NULL,
    support_phone VARCHAR(30),
    whatsapp_number VARCHAR(30),
    bw_rate_per_side DECIMAL(10, 2) NOT NULL,
    color_rate_per_side DECIMAL(10, 2) NOT NULL,
    minimum_order_amount DECIMAL(10, 2) NOT NULL,
    accepting_orders BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE print_orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(32) NOT NULL,
    customer_id BIGINT NOT NULL,
    order_status VARCHAR(30) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,

    -- Common order-level printing preferences applied to every PDF in the order
    color_mode VARCHAR(10) NOT NULL,
    page_selection VARCHAR(10) NOT NULL,
    custom_page_range VARCHAR(100),
    copies INT NOT NULL,
    print_sides VARCHAR(10) NOT NULL,

    -- Server-computed pricing snapshot (billing strictly per printed side)
    document_count INT NOT NULL,
    total_source_pages INT NOT NULL,
    selected_pages_total INT NOT NULL,
    printed_sides INT NOT NULL,
    estimated_sheets INT NOT NULL,
    rate_per_side DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    minimum_order_adjustment DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    final_total DECIMAL(10, 2) NOT NULL,

    cancel_reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_print_orders_code UNIQUE (order_code),
    CONSTRAINT fk_print_orders_customer FOREIGN KEY (customer_id) REFERENCES users (id)
);

CREATE INDEX idx_print_orders_customer_created ON print_orders (customer_id, created_at);
CREATE INDEX idx_print_orders_status ON print_orders (order_status);
CREATE INDEX idx_print_orders_payment_status ON print_orders (payment_status);

CREATE TABLE order_documents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    page_count INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_order_documents_order FOREIGN KEY (order_id) REFERENCES print_orders (id) ON DELETE CASCADE
);

CREATE INDEX idx_order_documents_order_id ON order_documents (order_id);

CREATE TABLE payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    provider VARCHAR(30) NOT NULL,
    provider_order_id VARCHAR(120),
    provider_payment_id VARCHAR(120),
    payment_method VARCHAR(40),
    status VARCHAR(30) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    verified_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES print_orders (id)
);

CREATE INDEX idx_payments_order_id ON payments (order_id);
CREATE INDEX idx_payments_provider_payment_id ON payments (provider_payment_id);

CREATE TABLE order_status_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    note TEXT NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    actor_user_id BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_status_history_order FOREIGN KEY (order_id) REFERENCES print_orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_status_history_actor FOREIGN KEY (actor_user_id) REFERENCES users (id)
);

CREATE INDEX idx_status_history_order_created ON order_status_history (order_id, created_at);
