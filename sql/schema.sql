-- Flood Guardians – MySQL schema (local + Amazon RDS)
-- Charset utf8mb4 for Nepali text support

CREATE DATABASE IF NOT EXISTS flood_guardians
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE flood_guardians;

-- ─── users ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(120)  NOT NULL,
  email         VARCHAR(191)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  phone         VARCHAR(30)   NULL,
  role          ENUM('public', 'admin') NOT NULL DEFAULT 'public',
  auth_provider VARCHAR(20)   NOT NULL DEFAULT 'local',
  google_sub    VARCHAR(64)   NULL,
  notify_status VARCHAR(20)   NOT NULL DEFAULT 'none',
  sns_subscription_arn VARCHAR(255) NULL,
  is_active     TINYINT(1)    NOT NULL DEFAULT 1,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_google_sub (google_sub),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

-- ─── alerts ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title          VARCHAR(200)  NOT NULL,
  message        TEXT          NOT NULL,
  level          ENUM('Alert', 'Warning', 'Danger') NOT NULL DEFAULT 'Alert',
  affected_area  VARCHAR(255)  NOT NULL,
  status         ENUM('draft', 'active', 'inactive') NOT NULL DEFAULT 'draft',
  created_by     INT UNSIGNED  NOT NULL,
  published_at   DATETIME      NULL,
  deactivated_at DATETIME      NULL,
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_alerts_user
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  KEY idx_alerts_status (status),
  KEY idx_alerts_level (level),
  KEY idx_alerts_published (published_at)
) ENGINE=InnoDB;

-- ─── evacuation_centres ──────────────────────────────────
CREATE TABLE IF NOT EXISTS evacuation_centres (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(200)  NOT NULL,
  address        VARCHAR(255)  NOT NULL,
  district       VARCHAR(100)  NOT NULL,
  capacity       INT UNSIGNED  NULL,
  contact_number VARCHAR(30)   NULL,
  status         ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_centres_status (status),
  KEY idx_centres_district (district)
) ENGINE=InnoDB;

-- ─── preparedness_guides ─────────────────────────────────
CREATE TABLE IF NOT EXISTS preparedness_guides (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(200)  NOT NULL,
  content      MEDIUMTEXT    NOT NULL,
  category     VARCHAR(100)  NOT NULL DEFAULT 'General',
  is_published TINYINT(1)    NOT NULL DEFAULT 1,
  created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_guides_category (category)
) ENGINE=InnoDB;
