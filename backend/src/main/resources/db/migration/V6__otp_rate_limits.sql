-- PrintTogether Wave 4 Stage A: persistent OTP rate-limit events.
-- Survives application restarts and protects against concurrent bursts.
-- Portable SQL compatible with MySQL 8.4 and H2 (MODE=MySQL).

CREATE TABLE otp_rate_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    mobile VARCHAR(20) NOT NULL,
    client_ip VARCHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_otp_rate_mobile_created ON otp_rate_events (mobile, created_at);
CREATE INDEX idx_otp_rate_ip_created ON otp_rate_events (client_ip, created_at);
