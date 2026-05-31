-- ================================================================
-- FoodBridge Database Initialization Script
-- ================================================================

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_location ON users(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_food_listings_status ON food_listings(status);
CREATE INDEX IF NOT EXISTS idx_food_listings_expiry ON food_listings(expiry_time);
CREATE INDEX IF NOT EXISTS idx_food_listings_restaurant ON food_listings(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_donation_tasks_status ON donation_tasks(status);
CREATE INDEX IF NOT EXISTS idx_donation_tasks_ngo ON donation_tasks(ngo_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- ================================================================
-- Demo Users (password = 'demo123' hashed with BCrypt)
-- ================================================================
-- The hash below is for the password 'demo123'
-- Generated with BCrypt strength 10

-- Demo Restaurant
INSERT INTO users (email, password, role, address, latitude, longitude, organization_name, phone_number, created_at, updated_at)
SELECT 'restaurant@demo.com',
       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
       'RESTAURANT',
       '123 Main Street, New York, NY 10001',
       40.7128, -74.0060,
       'Bella Italia Restaurant',
       '+1-555-0101',
       NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'restaurant@demo.com');

-- Demo NGO
INSERT INTO users (email, password, role, address, latitude, longitude, organization_name, phone_number, created_at, updated_at)
SELECT 'ngo@demo.com',
       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
       'NGO',
       '456 Charity Avenue, New York, NY 10002',
       40.7580, -73.9855,
       'Community Aid Foundation',
       '+1-555-0202',
       NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'ngo@demo.com');

-- Demo Admin
INSERT INTO users (email, password, role, address, latitude, longitude, organization_name, phone_number, created_at, updated_at)
SELECT 'admin@demo.com',
       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
       'ADMIN',
       '789 Admin Boulevard, New York, NY 10003',
       40.7614, -73.9776,
       'FoodBridge Platform Admin',
       '+1-555-0303',
       NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@demo.com');

-- Note: All demo accounts use password: demo123