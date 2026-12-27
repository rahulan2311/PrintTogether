-- Default Version 1.0 business settings seed.
-- IMPORTANT: Update private_pickup_address and private_pickup_instructions securely
-- in your environment or operator settings once deployed. Never commit real residential addresses.
INSERT INTO business_settings (
    id,
    business_name,
    public_pickup_area,
    private_pickup_address,
    private_pickup_instructions,
    business_hours,
    support_phone,
    whatsapp_number,
    bw_rate_per_side,
    color_rate_per_side,
    minimum_order_amount,
    accepting_orders
) VALUES (
    1,
    'PrintTogether',
    'Home pickup available in Tambaram West.',
    'Configure private residential address via operator settings.',
    'Show your Order ID at the pickup desk once status is Ready for Pickup.',
    '6:00 AM - 12:00 Midnight (Daily)',
    NULL,
    NULL,
    3.00,
    10.00,
    10.00,
    TRUE
);
