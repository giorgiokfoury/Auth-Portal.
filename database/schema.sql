-- Auth Portal — MySQL schema
-- Run with: mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS auth_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE auth_portal;

-- Drop for a clean re-run during development (comment out to preserve data).
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone_country VARCHAR(80) NOT NULL,
  phone_country_code VARCHAR(10) NOT NULL,
  phone_number VARCHAR(30) NOT NULL,
  phone_number_e164 VARCHAR(30) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  reset_token_hash VARCHAR(255) NULL,
  reset_token_expires DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Useful indexes (email + phone are already UNIQUE, which creates indexes;
-- these named indexes are explicit and add the reset-token lookup index).
CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_phone_e164 ON users (phone_number_e164);
CREATE INDEX idx_users_reset_token ON users (reset_token_hash);
