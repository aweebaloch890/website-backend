-- TORONTO ROLEPLAY - MariaDB Schema
-- Run with: mysql -u user -p toronto_roleplay < 001_schema.sql

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------
-- Users & Auth
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NULL,
  display_name  VARCHAR(120) NOT NULL,
  role          ENUM('owner','admin','gang_leader','department_leader','player') NOT NULL DEFAULT 'player',
  discord_id    VARCHAR(32) NULL,
  discord_username VARCHAR(120) NULL,
  avatar_url    VARCHAR(512) NULL,
  fivem_license VARCHAR(128) NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  is_banned     TINYINT(1) NOT NULL DEFAULT 0,
  ban_reason    TEXT NULL,
  ban_expires_at DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_discord (discord_id),
  KEY idx_users_role (role),
  KEY idx_users_banned (is_banned)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_permissions (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  permission  VARCHAR(80) NOT NULL,
  granted     TINYINT(1) NOT NULL DEFAULT 1,
  granted_by  BIGINT UNSIGNED NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_perm (user_id, permission),
  CONSTRAINT fk_admin_perm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NULL,
  action      VARCHAR(120) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id   BIGINT UNSIGNED NULL,
  details     JSON NULL,
  ip_address  VARCHAR(45) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_user (user_id),
  KEY idx_logs_action (action),
  KEY idx_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Website Settings (key-value + typed)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key   VARCHAR(120) NOT NULL,
  setting_value LONGTEXT NULL,
  value_type    ENUM('string','number','boolean','json','color') NOT NULL DEFAULT 'string',
  updated_by    BIGINT UNSIGNED NULL,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Media Library
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS media (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  filename      VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type     VARCHAR(120) NOT NULL,
  size_bytes    BIGINT UNSIGNED NOT NULL DEFAULT 0,
  path          VARCHAR(512) NOT NULL,
  folder        VARCHAR(120) NULL DEFAULT 'general',
  category      VARCHAR(80) NULL,
  uploaded_by   BIGINT UNSIGNED NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_folder (folder),
  KEY idx_media_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Departments
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug            VARCHAR(80) NOT NULL,
  name            VARCHAR(120) NOT NULL,
  description     TEXT NULL,
  color           VARCHAR(20) NULL DEFAULT '#3b82f6',
  logo_url        VARCHAR(512) NULL,
  banner_url      VARCHAR(512) NULL,
  uniform_url     VARCHAR(512) NULL,
  requirements    TEXT NULL,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  sort_order      INT NOT NULL DEFAULT 0,
  leader_user_id  BIGINT UNSIGNED NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dept_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS department_members (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  department_id BIGINT UNSIGNED NOT NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  rank_title    VARCHAR(80) NULL,
  is_leader     TINYINT(1) NOT NULL DEFAULT 0,
  joined_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dept_member (department_id, user_id),
  CONSTRAINT fk_dm_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_dm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Gangs
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS gangs (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug            VARCHAR(80) NOT NULL,
  name            VARCHAR(120) NOT NULL,
  description     TEXT NULL,
  category        ENUM('legal','illegal') NOT NULL DEFAULT 'illegal',
  color           VARCHAR(20) NULL DEFAULT '#ef4444',
  logo_url        VARCHAR(512) NULL,
  banner_url      VARCHAR(512) NULL,
  requirements    TEXT NULL,
  discord_info    VARCHAR(255) NULL,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  leader_user_id  BIGINT UNSIGNED NULL,
  member_count    INT NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_gang_slug (slug),
  KEY idx_gang_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gang_members (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  gang_id       BIGINT UNSIGNED NOT NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  rank_title    VARCHAR(80) NULL,
  is_leader     TINYINT(1) NOT NULL DEFAULT 0,
  joined_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_gang_member (gang_id, user_id),
  CONSTRAINT fk_gm_gang FOREIGN KEY (gang_id) REFERENCES gangs(id) ON DELETE CASCADE,
  CONSTRAINT fk_gm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Applications (unified)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS applications (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_type ENUM(
    'whitelist','police','justice','mechanic','government','ems','news',
    'legal_gang','illegal_gang','gang_leader','custom'
  ) NOT NULL,
  target_id       BIGINT UNSIGNED NULL COMMENT 'department_id or gang_id',
  user_id         BIGINT UNSIGNED NOT NULL,
  answers         JSON NOT NULL,
  status          ENUM('pending','under_review','accepted','rejected','info_required') NOT NULL DEFAULT 'pending',
  assigned_to     BIGINT UNSIGNED NULL,
  admin_notes     TEXT NULL,
  decision_reason TEXT NULL,
  decided_by      BIGINT UNSIGNED NULL,
  decided_at      DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_app_type (application_type),
  KEY idx_app_status (status),
  KEY idx_app_user (user_id),
  KEY idx_app_target (target_id),
  CONSTRAINT fk_app_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS application_history (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id  BIGINT UNSIGNED NOT NULL,
  actor_id        BIGINT UNSIGNED NULL,
  from_status     VARCHAR(40) NULL,
  to_status       VARCHAR(40) NOT NULL,
  note            TEXT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ah_app (application_id),
  CONSTRAINT fk_ah_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- News / Rules / Announcements
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS posts (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  type          ENUM('news','announcement','rule','event','update') NOT NULL DEFAULT 'news',
  title         VARCHAR(255) NOT NULL,
  slug          VARCHAR(255) NOT NULL,
  content       LONGTEXT NOT NULL,
  excerpt       TEXT NULL,
  thumbnail_url VARCHAR(512) NULL,
  is_published  TINYINT(1) NOT NULL DEFAULT 0,
  is_featured   TINYINT(1) NOT NULL DEFAULT 0,
  published_at  DATETIME NULL,
  author_id     BIGINT UNSIGNED NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_post_slug (slug),
  KEY idx_post_type (type),
  KEY idx_post_published (is_published, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Store
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS store_packages (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120) NOT NULL,
  description   TEXT NULL,
  price_cents   INT NOT NULL DEFAULT 0,
  currency      VARCHAR(10) NOT NULL DEFAULT 'USD',
  coins         INT NOT NULL DEFAULT 0,
  image_url     VARCHAR(512) NULL,
  is_featured   TINYINT(1) NOT NULL DEFAULT 0,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Notifications
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(255) NOT NULL,
  body          TEXT NULL,
  type          VARCHAR(60) NULL,
  link          VARCHAR(512) NULL,
  is_read       TINYINT(1) NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user (user_id, is_read),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Discord announcement log (prevent duplicates)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS discord_announcements (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id BIGINT UNSIGNED NULL,
  channel_id    VARCHAR(32) NOT NULL,
  message_id    VARCHAR(32) NULL,
  payload       JSON NULL,
  status        ENUM('pending','sent','failed') NOT NULL DEFAULT 'pending',
  error_message TEXT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_da_app (application_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
