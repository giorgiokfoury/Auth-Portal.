-- Auth Portal — seed data
-- Run with: mysql -u root -p < database/seed.sql
--
-- Demo user credentials (see README):
--   Email:    demo@authportal.com
--   Password: Demo@1234
--
-- The password below is a bcrypt hash (NOT plain text) for "Demo@1234".

USE auth_portal;

INSERT INTO users
  (full_name, email, phone_country, phone_country_code, phone_number, phone_number_e164, password_hash)
VALUES
  (
    'Demo User',
    'demo@authportal.com',
    'Lebanon',
    '+961',
    '70123456',
    '+96170123456',
    '$2b$12$orC4MJZCeTHFpn0etqIGJ.u4m8dDa99Ptn.aYMBfBllK0K6Fc7T1u'
  )
ON DUPLICATE KEY UPDATE email = email;
