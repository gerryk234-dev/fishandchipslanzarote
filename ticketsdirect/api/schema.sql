-- Booking database for the Tickets Direct site.
-- Create a MySQL database + user in cPanel, then import this file (phpMyAdmin → Import,
-- or: mysql -u USER -p DB < schema.sql).

CREATE TABLE IF NOT EXISTS bookings (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  reference      VARCHAR(32)  NOT NULL UNIQUE,
  status         ENUM('pending','confirmed','cancelled') NOT NULL DEFAULT 'pending',
  lang           VARCHAR(5)   NOT NULL DEFAULT 'en',
  customer_name  VARCHAR(160) NOT NULL,
  customer_email VARCHAR(190) NOT NULL,
  customer_phone VARCHAR(60)  NOT NULL,
  hotel          VARCHAR(190) DEFAULT NULL,
  pickup         VARCHAR(190) DEFAULT NULL,
  notes          TEXT         DEFAULT NULL,
  total          DECIMAL(10,2) NOT NULL DEFAULT 0,
  deposit        DECIMAL(10,2) NOT NULL DEFAULT 0,
  currency       VARCHAR(8)   NOT NULL DEFAULT 'EUR',
  items_json     MEDIUMTEXT   NOT NULL,
  source         VARCHAR(40)  NOT NULL DEFAULT 'website',
  supplier       VARCHAR(60)  DEFAULT NULL,   -- which partner/adapter (for the real-time connector, Part 2)
  ip             VARCHAR(64)  DEFAULT NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  confirmed_at   DATETIME     DEFAULT NULL,
  INDEX idx_status (status),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_notes (
  reference VARCHAR(32) PRIMARY KEY,
  note TEXT NOT NULL,
  revision INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
