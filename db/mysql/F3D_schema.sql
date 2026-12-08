-- ============================================================
-- Fraktal 3D — esquema local MySQL 8.0
-- Schema: F3D
--
-- IMPORTANTE:
--   Este script es para el entorno local MySQL.
--   NO es el esquema de Supabase/Postgres y no reproduce
--   Supabase Auth, Storage ni RLS. La app Astro sigue usando
--   Supabase hasta que se defina una capa API para MySQL.
--
-- Ejecutar:
--   mysql -u <usuario> -p < db/mysql/F3D_schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS `F3D`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `F3D`;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ------------------------------------------------------------
-- Roles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `roles` (
  `id_role` CHAR(36) NOT NULL,
  `name` VARCHAR(32) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_role`),
  UNIQUE KEY `roles_name_key` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Tenants / tiendas de impresión 3D
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `clients` (
  `id_client` CHAR(36) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `legal_name` VARCHAR(200) NULL,
  `description` TEXT NULL,
  `logo_url` TEXT NULL,
  `primary_color` VARCHAR(16) NULL,
  `secondary_color` VARCHAR(16) NULL,
  `website` VARCHAR(255) NULL,
  `city` VARCHAR(120) NULL DEFAULT 'Medellín',
  `country` VARCHAR(120) NULL DEFAULT 'Colombia',
  `contact_email` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `allow_configurator` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_client`),
  UNIQUE KEY `clients_slug_key` (`slug`),
  KEY `idx_clients_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Perfiles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `profiles` (
  `id` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NULL,
  `id_role` CHAR(36) NOT NULL,
  `first_name` VARCHAR(120) NOT NULL,
  `last_name` VARCHAR(120) NULL,
  `phone` VARCHAR(40) NULL,
  `email` VARCHAR(255) NULL,
  `image_url` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `profiles_email_key` (`email`),
  KEY `idx_profiles_client` (`client_id`),
  KEY `idx_profiles_role` (`id_role`),
  CONSTRAINT `fk_profile_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE SET NULL,
  CONSTRAINT `fk_profile_role` FOREIGN KEY (`id_role`) REFERENCES `roles` (`id_role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Planes B2B y suscripciones
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `plans` (
  `id_plan` CHAR(36) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `price_monthly` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `currency` CHAR(3) NOT NULL DEFAULT 'COP',
  `max_products` INT NULL,
  `max_monthly_orders` INT NULL,
  `features` JSON NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_plan`),
  UNIQUE KEY `plans_code_key` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id_subscription` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NOT NULL,
  `plan_id` CHAR(36) NOT NULL,
  `status` ENUM('TRIAL','ACTIVE','PAST_DUE','CANCELLED') NOT NULL DEFAULT 'TRIAL',
  `starts_at` DATE NOT NULL,
  `current_period_end` DATE NULL,
  `cancelled_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_subscription`),
  KEY `idx_subscriptions_client` (`client_id`, `status`),
  KEY `idx_subscriptions_plan` (`plan_id`),
  CONSTRAINT `fk_subscription_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE,
  CONSTRAINT `fk_subscription_plan` FOREIGN KEY (`plan_id`) REFERENCES `plans` (`id_plan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Catálogo
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `product_categories` (
  `id_category` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NULL,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_category`),
  UNIQUE KEY `product_categories_client_slug_key` (`client_id`, `slug`),
  KEY `idx_categories_client` (`client_id`),
  CONSTRAINT `fk_category_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id_product` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NOT NULL,
  `category_id` CHAR(36) NULL,
  `name` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(200) NULL,
  `sku` VARCHAR(80) NULL,
  `description` TEXT NULL,
  `price` DECIMAL(12,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'COP',
  `stock` INT NOT NULL DEFAULT 0,
  `image_url` TEXT NULL,
  `material` VARCHAR(80) NULL,
  `dimensions` JSON NULL,
  `print_time_hours` DECIMAL(6,2) NULL,
  `stl_file_url` TEXT NULL,
  `is_customizable` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_product`),
  UNIQUE KEY `products_client_slug_key` (`client_id`, `slug`),
  KEY `idx_products_client_active` (`client_id`, `is_active`),
  KEY `idx_products_category` (`category_id`),
  CONSTRAINT `fk_product_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE,
  CONSTRAINT `fk_product_category` FOREIGN KEY (`category_id`) REFERENCES `product_categories` (`id_category`) ON DELETE SET NULL,
  CONSTRAINT `chk_products_price` CHECK (`price` >= 0),
  CONSTRAINT `chk_products_stock` CHECK (`stock` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Pedidos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `orders` (
  `id_order` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NOT NULL,
  `customer_id` CHAR(36) NOT NULL,
  `order_number` VARCHAR(40) NOT NULL,
  `status` ENUM('PENDING','CONFIRMED','IN_PRODUCTION','READY','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `shipping` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `currency` CHAR(3) NOT NULL DEFAULT 'COP',
  `notes` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_order`),
  UNIQUE KEY `orders_number_key` (`order_number`),
  KEY `idx_orders_client_status` (`client_id`, `status`, `created_at`),
  KEY `idx_orders_customer` (`customer_id`),
  CONSTRAINT `fk_order_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_customer` FOREIGN KEY (`customer_id`) REFERENCES `profiles` (`id`),
  CONSTRAINT `chk_orders_total` CHECK (`total` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id_order_item` CHAR(36) NOT NULL,
  `order_id` CHAR(36) NOT NULL,
  `product_id` CHAR(36) NOT NULL,
  `quantity` INT NOT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `customization` JSON NULL,
  `subtotal` DECIMAL(12,2) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_order_item`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_product` (`product_id`),
  CONSTRAINT `fk_order_item_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id_order`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id_product`),
  CONSTRAINT `chk_order_items_quantity` CHECK (`quantity` > 0),
  CONSTRAINT `chk_order_items_price` CHECK (`unit_price` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Pagos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payments` (
  `id_payment` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NULL,
  `user_id` CHAR(36) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'COP',
  `payment_method` ENUM('CASH','TRANSFER','CARD','ONLINE') NOT NULL DEFAULT 'CARD',
  `status` ENUM('PENDING','PAID','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  `payment_type` ENUM('SUBSCRIPTION','ORDER','STL_DOWNLOAD') NOT NULL DEFAULT 'ORDER',
  `concept` VARCHAR(255) NULL,
  `provider` VARCHAR(80) NULL,
  `provider_reference` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_payment`),
  KEY `idx_payments_client_status` (`client_id`, `status`, `created_at`),
  KEY `idx_payments_user` (`user_id`),
  CONSTRAINT `fk_payment_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE SET NULL,
  CONSTRAINT `fk_payment_user` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_payments_amount` CHECK (`amount` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Documentos del tenant
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `documents` (
  `id_document` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_type` VARCHAR(120) NOT NULL,
  `size_bytes` INT NOT NULL DEFAULT 0,
  `file_url` TEXT NULL,
  `storage_path` TEXT NULL,
  `document_type` ENUM('INVOICE','CONTRACT','SPEC','OTHER') NOT NULL DEFAULT 'OTHER',
  `is_public` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_document`),
  KEY `idx_documents_client` (`client_id`),
  KEY `idx_documents_user` (`user_id`),
  CONSTRAINT `fk_document_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE,
  CONSTRAINT `fk_document_user` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Notificaciones
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
  `id_notification` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NULL,
  `user_id` CHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('info','success','warning','error') NOT NULL DEFAULT 'info',
  `audience` ENUM('USER','TENANT_ADMIN','F3D') NOT NULL DEFAULT 'USER',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `link` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_notification`),
  KEY `idx_notifications_user_read` (`user_id`, `is_read`, `created_at`),
  KEY `idx_notifications_client` (`client_id`),
  CONSTRAINT `fk_notification_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE,
  CONSTRAINT `fk_notification_user` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Configurador B2C y STL
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shelf_configurations` (
  `id_configuration` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NULL,
  `user_id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `width_cm` DECIMAL(8,2) NOT NULL,
  `height_cm` DECIMAL(8,2) NOT NULL,
  `depth_cm` DECIMAL(8,2) NOT NULL,
  `levels` INT NOT NULL DEFAULT 3,
  `column_count` INT NOT NULL DEFAULT 3,
  `material` VARCHAR(80) NOT NULL DEFAULT 'PETG',
  `color` VARCHAR(80) NULL,
  `modules` JSON NULL,
  `status` ENUM('DRAFT','READY','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_configuration`),
  KEY `idx_configurations_user` (`user_id`, `status`),
  KEY `idx_configurations_client` (`client_id`),
  CONSTRAINT `fk_configuration_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE SET NULL,
  CONSTRAINT `fk_configuration_user` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_configuration_dims` CHECK (`width_cm` > 0 AND `height_cm` > 0 AND `depth_cm` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stl_files` (
  `id_stl` CHAR(36) NOT NULL,
  `configuration_id` CHAR(36) NOT NULL,
  `storage_path` TEXT NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `size_bytes` INT NOT NULL DEFAULT 0,
  `checksum` VARCHAR(128) NULL,
  `version` INT NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_stl`),
  KEY `idx_stl_configuration` (`configuration_id`),
  CONSTRAINT `fk_stl_configuration` FOREIGN KEY (`configuration_id`) REFERENCES `shelf_configurations` (`id_configuration`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stl_downloads` (
  `id_download` CHAR(36) NOT NULL,
  `configuration_id` CHAR(36) NOT NULL,
  `stl_id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `payment_id` CHAR(36) NULL,
  `price` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `download_count` INT NOT NULL DEFAULT 0,
  `last_downloaded_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_download`),
  KEY `idx_downloads_user` (`user_id`),
  KEY `idx_downloads_configuration` (`configuration_id`),
  CONSTRAINT `fk_download_configuration` FOREIGN KEY (`configuration_id`) REFERENCES `shelf_configurations` (`id_configuration`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_stl` FOREIGN KEY (`stl_id`) REFERENCES `stl_files` (`id_stl`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_user` FOREIGN KEY (`user_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id_payment`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Producción y auditoría
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `production_jobs` (
  `id_job` CHAR(36) NOT NULL,
  `client_id` CHAR(36) NOT NULL,
  `order_id` CHAR(36) NOT NULL,
  `assigned_to` CHAR(36) NULL,
  `status` ENUM('QUEUED','PRINTING','POST_PROCESSING','DONE','CANCELLED') NOT NULL DEFAULT 'QUEUED',
  `due_date` DATE NULL,
  `notes` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_job`),
  KEY `idx_jobs_client_status` (`client_id`, `status`),
  KEY `idx_jobs_order` (`order_id`),
  CONSTRAINT `fk_job_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE CASCADE,
  CONSTRAINT `fk_job_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id_order`) ON DELETE CASCADE,
  CONSTRAINT `fk_job_assigned` FOREIGN KEY (`assigned_to`) REFERENCES `profiles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_log` (
  `id_log` CHAR(36) NOT NULL,
  `actor_id` CHAR(36) NULL,
  `client_id` CHAR(36) NULL,
  `action` VARCHAR(120) NOT NULL,
  `entity` VARCHAR(120) NOT NULL,
  `entity_id` CHAR(36) NULL,
  `metadata` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_log`),
  KEY `idx_audit_actor` (`actor_id`),
  KEY `idx_audit_client` (`client_id`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_audit_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id_client`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Vistas de compatibilidad con el modelo anterior
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW `sales` AS
SELECT
  `id_order` AS `id_sale`,
  `client_id`,
  `customer_id` AS `id_user`,
  `total`,
  `created_at`
FROM `orders`;

CREATE OR REPLACE VIEW `sale_details` AS
SELECT
  `order_id` AS `id_sale`,
  `product_id` AS `id_product`,
  `quantity`,
  `unit_price`
FROM `order_items`;

-- ------------------------------------------------------------
-- Datos base
-- ------------------------------------------------------------
INSERT IGNORE INTO `roles` (`id_role`, `name`) VALUES
  ('00000000-0000-4000-8000-000000000001', 'F3D'),
  ('00000000-0000-4000-8000-000000000002', 'ADMIN'),
  ('f82da42a-567c-4c1d-a62b-157278502a34', 'CUSTOMER');

INSERT IGNORE INTO `clients`
  (`id_client`, `name`, `slug`, `legal_name`, `description`, `primary_color`, `secondary_color`, `city`, `country`, `contact_email`, `is_active`, `allow_configurator`)
VALUES
  ('61018d17-beb6-42ef-9665-e9a6269639b0', 'Fraktal Lab', 'fraktal-lab', 'Fraktal Lab S.A.S.', 'Estudio de impresión 3D especializado en mobiliario modular y estanterías personalizadas.', '#2880D8', '#F8D808', 'Medellín', 'Colombia', 'hola@fraktallab.co', 1, 1),
  ('6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', 'Nodo 3D', 'nodo-3d', 'Nodo 3D S.A.S.', 'Taller de impresión 3D enfocado en organizadores, decoración y piezas a medida.', '#1F6FB2', '#F8D808', 'Medellín', 'Colombia', 'hola@nodo3d.co', 1, 1);

INSERT IGNORE INTO `profiles`
  (`id`, `client_id`, `id_role`, `first_name`, `last_name`, `phone`, `email`, `is_active`)
VALUES
  ('b8a70c84-9a9e-438b-b3ba-d31422b6c2d8', NULL, '00000000-0000-4000-8000-000000000001', 'Fraktal', 'Admin', '3000000000', 'test@gmail.com', 1),
  ('d1d400ac-041a-4f71-a3dc-7ea420435d3c', '61018d17-beb6-42ef-9665-e9a6269639b0', '00000000-0000-4000-8000-000000000002', 'Coach', 'Fraktal Lab', '3000000001', 'coach@gmail.com', 1),
  ('e67033d8-2d2a-4a88-bd36-35d1091d4a22', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', '00000000-0000-4000-8000-000000000002', 'Admin', 'Nodo 3D', '3000000002', 'clientbuser@gmail.com', 1),
  ('b4455bac-8828-4cef-8baa-aba094117799', NULL, 'f82da42a-567c-4c1d-a62b-157278502a34', 'Sebas', 'Cliente', '3000000003', 'club2@gmail.com', 1);

INSERT IGNORE INTO `plans`
  (`id_plan`, `code`, `name`, `description`, `price_monthly`, `currency`, `max_products`, `max_monthly_orders`, `features`, `is_active`)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'STARTER', 'Starter', 'Tienda básica para validar el catálogo 3D.', 49000.00, 'COP', 20, 50, JSON_OBJECT('configurator', false, 'support', 'email'), 1),
  ('10000000-0000-4000-8000-000000000002', 'PRO', 'Pro', 'Tienda completa con configurador y pedidos.', 99000.00, 'COP', 100, 500, JSON_OBJECT('configurator', true, 'support', 'priority'), 1),
  ('10000000-0000-4000-8000-000000000003', 'ENTERPRISE', 'Enterprise', 'Catálogo y operación a escala.', 249000.00, 'COP', NULL, NULL, JSON_OBJECT('configurator', true, 'support', 'dedicated', 'multi_user', true), 1);

INSERT IGNORE INTO `subscriptions`
  (`id_subscription`, `client_id`, `plan_id`, `status`, `starts_at`, `current_period_end`)
VALUES
  ('11000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', '10000000-0000-4000-8000-000000000002', 'ACTIVE', '2026-12-01', '2027-01-01'),
  ('11000000-0000-4000-8000-000000000002', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', '10000000-0000-4000-8000-000000000001', 'TRIAL', '2026-12-01', '2026-12-15');

INSERT IGNORE INTO `product_categories`
  (`id_category`, `client_id`, `name`, `slug`, `description`, `sort_order`, `is_active`)
VALUES
  ('20000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', 'Estanterías', 'estanterias', 'Estanterías modulares impresas en 3D.', 1, 1),
  ('20000000-0000-4000-8000-000000000002', '61018d17-beb6-42ef-9665-e9a6269639b0', 'Organizadores', 'organizadores', 'Organizadores y piezas de escritorio.', 2, 1),
  ('20000000-0000-4000-8000-000000000003', '61018d17-beb6-42ef-9665-e9a6269639b0', 'Accesorios', 'accesorios', 'Soportes y accesorios modulares.', 3, 1),
  ('20000000-0000-4000-8000-000000000004', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', 'Estanterías', 'estanterias', 'Línea de estanterías de Nodo 3D.', 1, 1),
  ('20000000-0000-4000-8000-000000000005', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', 'Decoración', 'decoracion', 'Piezas decorativas impresas en 3D.', 2, 1);

INSERT IGNORE INTO `products`
  (`id_product`, `client_id`, `category_id`, `name`, `slug`, `sku`, `description`, `price`, `stock`, `material`, `dimensions`, `print_time_hours`, `is_customizable`, `is_active`)
VALUES
  ('4dbb2b3c-7b92-48bd-81fc-69c003825130', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', '20000000-0000-4000-8000-000000000004', 'Estantería Modular Hexa', 'estanteria-modular-hexa', 'N3D-HEX-001', 'Estantería hexagonal de módulos apilables, impresa en PETG. Diseñada para colecciones y espacios pequeños.', 189000.00, 12, 'PETG', JSON_OBJECT('width_cm', 40, 'height_cm', 40, 'depth_cm', 30), 18.00, 1, 1),
  ('40fa6c39-a35a-478e-ac0e-3eae21e2a5a8', '61018d17-beb6-42ef-9665-e9a6269639b0', '20000000-0000-4000-8000-000000000001', 'Estantería Flotante Onda', 'estanteria-flotante-onda', 'FL-OND-002', 'Estantería flotante de líneas orgánicas, impresa en PLA+ y lista para montaje.', 149000.00, 8, 'PLA+', JSON_OBJECT('width_cm', 80, 'height_cm', 25, 'depth_cm', 18), 14.00, 1, 1),
  ('8c8e85db-9ef8-4854-8986-6753819f831d', '61018d17-beb6-42ef-9665-e9a6269639b0', '20000000-0000-4000-8000-000000000002', 'Organizador Grid de Escritorio', 'organizador-grid-escritorio', 'FL-GRD-003', 'Organizador modular para escritorio con divisiones configurables.', 65000.00, 25, 'PLA', JSON_OBJECT('width_cm', 30, 'height_cm', 15, 'depth_cm', 12), 6.00, 1, 1),
  ('f3b223a2-dc22-4799-ba06-30067ca8ee0a', '61018d17-beb6-42ef-9665-e9a6269639b0', '20000000-0000-4000-8000-000000000001', 'Módulo Esquinero Nido', 'modulo-esquinero-nido', 'FL-NID-004', 'Módulo esquinero apilable para completar estanterías modulares.', 95000.00, 10, 'PETG', JSON_OBJECT('width_cm', 35, 'height_cm', 35, 'depth_cm', 35), 12.00, 1, 1),
  ('4774ff91-1d3f-4cf1-a5ef-47b6f45e4a55', '61018d17-beb6-42ef-9665-e9a6269639b0', '20000000-0000-4000-8000-000000000003', 'Set de Soportes Cubo', 'set-soportes-cubo', 'FL-CUB-005', 'Set de cuatro soportes modulares para estanterías y organizadores.', 45000.00, 30, 'PLA', JSON_OBJECT('width_cm', 12, 'height_cm', 12, 'depth_cm', 12), 4.00, 1, 1);

INSERT IGNORE INTO `orders`
  (`id_order`, `client_id`, `customer_id`, `order_number`, `status`, `subtotal`, `shipping`, `total`, `currency`, `notes`)
VALUES
  ('30000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', 'b4455bac-8828-4cef-8baa-aba094117799', 'FL-2026-0001', 'IN_PRODUCTION', 363000.00, 15000.00, 378000.00, 'COP', 'Pedido demo de estanterías para cliente B2C.'),
  ('30000000-0000-4000-8000-000000000002', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', 'b4455bac-8828-4cef-8baa-aba094117799', 'N3D-2026-0001', 'PENDING', 189000.00, 12000.00, 201000.00, 'COP', 'Pedido demo pendiente de confirmación.'),
  ('30000000-0000-4000-8000-000000000003', '61018d17-beb6-42ef-9665-e9a6269639b0', 'b4455bac-8828-4cef-8baa-aba094117799', 'FL-2026-0002', 'DELIVERED', 140000.00, 0.00, 140000.00, 'COP', 'Pedido demo entregado.');

INSERT IGNORE INTO `order_items`
  (`id_order_item`, `order_id`, `product_id`, `quantity`, `unit_price`, `customization`, `subtotal`)
VALUES
  ('31000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '40fa6c39-a35a-478e-ac0e-3eae21e2a5a8', 2, 149000.00, NULL, 298000.00),
  ('31000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '8c8e85db-9ef8-4854-8986-6753819f831d', 1, 65000.00, NULL, 65000.00),
  ('31000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002', '4dbb2b3c-7b92-48bd-81fc-69c003825130', 1, 189000.00, NULL, 189000.00),
  ('31000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000003', 'f3b223a2-dc22-4799-ba06-30067ca8ee0a', 1, 95000.00, NULL, 95000.00),
  ('31000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000003', '4774ff91-1d3f-4cf1-a5ef-47b6f45e4a55', 1, 45000.00, NULL, 45000.00);

INSERT IGNORE INTO `payments`
  (`id_payment`, `client_id`, `user_id`, `amount`, `currency`, `payment_method`, `status`, `payment_type`, `concept`, `provider`, `provider_reference`)
VALUES
  ('40000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', 'b8a70c84-9a9e-438b-b3ba-d31422b6c2d8', 99000.00, 'COP', 'CARD', 'PAID', 'SUBSCRIPTION', 'Suscripción PRO Fraktal Lab', 'manual', 'SUB-FL-2026-12'),
  ('40000000-0000-4000-8000-000000000002', '61018d17-beb6-42ef-9665-e9a6269639b0', 'b4455bac-8828-4cef-8baa-aba094117799', 378000.00, 'COP', 'TRANSFER', 'PAID', 'ORDER', 'Pago pedido FL-2026-0001', 'manual', 'ORDER-FL-0001'),
  ('40000000-0000-4000-8000-000000000003', '61018d17-beb6-42ef-9665-e9a6269639b0', 'b4455bac-8828-4cef-8baa-aba094117799', 29000.00, 'COP', 'CARD', 'PAID', 'STL_DOWNLOAD', 'Descarga STL estantería personalizada', 'manual', 'STL-FL-0001');

INSERT IGNORE INTO `shelf_configurations`
  (`id_configuration`, `client_id`, `user_id`, `name`, `width_cm`, `height_cm`, `depth_cm`, `levels`, `column_count`, `material`, `color`, `modules`, `status`)
VALUES
  ('50000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', 'b4455bac-8828-4cef-8baa-aba094117799', 'Estantería Hexa 3 niveles', 120.00, 180.00, 35.00, 3, 3, 'PETG', 'Azul Fraktal', JSON_OBJECT('type', 'hexa', 'levels', 3, 'columns', 3, 'brackets', 'wall'), 'READY');

INSERT IGNORE INTO `stl_files`
  (`id_stl`, `configuration_id`, `storage_path`, `file_name`, `size_bytes`, `checksum`, `version`)
VALUES
  ('51000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'stl/fraktal-lab/config-001/v1.stl', 'fraktal-hexa-3n-v1.stl', 2457600, 'sha256-pending', 1);

INSERT IGNORE INTO `stl_downloads`
  (`id_download`, `configuration_id`, `stl_id`, `user_id`, `payment_id`, `price`, `download_count`, `last_downloaded_at`)
VALUES
  ('52000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '51000000-0000-4000-8000-000000000001', 'b4455bac-8828-4cef-8baa-aba094117799', '40000000-0000-4000-8000-000000000003', 29000.00, 1, '2026-12-07 23:00:00');

INSERT IGNORE INTO `documents`
  (`id_document`, `client_id`, `user_id`, `title`, `file_name`, `file_type`, `size_bytes`, `file_url`, `storage_path`, `document_type`, `is_public`, `sort_order`)
VALUES
  ('60000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', 'd1d400ac-041a-4f71-a3dc-7ea420435d3c', 'Ficha técnica Estantería Hexa', 'ficha-hexa.pdf', 'application/pdf', 0, NULL, 'documents/fraktal-lab/ficha-hexa.pdf', 'SPEC', 1, 1),
  ('60000000-0000-4000-8000-000000000002', '61018d17-beb6-42ef-9665-e9a6269639b0', 'd1d400ac-041a-4f71-a3dc-7ea420435d3c', 'Contrato B2B Fraktal Lab', 'contrato-fraktal-lab.pdf', 'application/pdf', 0, NULL, 'documents/fraktal-lab/contrato.pdf', 'CONTRACT', 0, 2);

INSERT IGNORE INTO `notifications`
  (`id_notification`, `client_id`, `user_id`, `title`, `message`, `type`, `audience`, `is_read`, `link`)
VALUES
  ('70000000-0000-4000-8000-000000000001', NULL, 'b8a70c84-9a9e-438b-b3ba-d31422b6c2d8', 'Panel F3D listo', 'El esquema local F3D fue creado con datos demo.', 'success', 'F3D', 0, '/admin'),
  ('70000000-0000-4000-8000-000000000002', '61018d17-beb6-42ef-9665-e9a6269639b0', 'd1d400ac-041a-4f71-a3dc-7ea420435d3c', 'Nuevo pedido en producción', 'El pedido FL-2026-0001 está en producción.', 'info', 'TENANT_ADMIN', 0, '/admin');

INSERT IGNORE INTO `production_jobs`
  (`id_job`, `client_id`, `order_id`, `assigned_to`, `status`, `due_date`, `notes`)
VALUES
  ('80000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', '30000000-0000-4000-8000-000000000001', 'd1d400ac-041a-4f71-a3dc-7ea420435d3c', 'PRINTING', '2026-12-12', 'Imprimir 2 Onda + 1 Grid.'),
  ('80000000-0000-4000-8000-000000000002', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', '30000000-0000-4000-8000-000000000002', 'e67033d8-2d2a-4a88-bd36-35d1091d4a22', 'QUEUED', '2026-12-15', 'Confirmar color antes de imprimir.');

INSERT IGNORE INTO `audit_log`
  (`id_log`, `actor_id`, `client_id`, `action`, `entity`, `entity_id`, `metadata`)
VALUES
  ('90000000-0000-4000-8000-000000000001', 'b8a70c84-9a9e-438b-b3ba-d31422b6c2d8', NULL, 'MIGRATION', 'schema', NULL, JSON_OBJECT('schema', 'F3D', 'source', 'fraktal3d-model', 'version', 1));

-- ------------------------------------------------------------
-- Verificación rápida
-- ------------------------------------------------------------
SELECT 'roles' AS table_name, COUNT(*) AS rows_count FROM `roles`
UNION ALL SELECT 'clients', COUNT(*) FROM `clients`
UNION ALL SELECT 'profiles', COUNT(*) FROM `profiles`
UNION ALL SELECT 'plans', COUNT(*) FROM `plans`
UNION ALL SELECT 'subscriptions', COUNT(*) FROM `subscriptions`
UNION ALL SELECT 'product_categories', COUNT(*) FROM `product_categories`
UNION ALL SELECT 'products', COUNT(*) FROM `products`
UNION ALL SELECT 'orders', COUNT(*) FROM `orders`
UNION ALL SELECT 'order_items', COUNT(*) FROM `order_items`
UNION ALL SELECT 'payments', COUNT(*) FROM `payments`
UNION ALL SELECT 'shelf_configurations', COUNT(*) FROM `shelf_configurations`
UNION ALL SELECT 'stl_files', COUNT(*) FROM `stl_files`
UNION ALL SELECT 'stl_downloads', COUNT(*) FROM `stl_downloads`
UNION ALL SELECT 'production_jobs', COUNT(*) FROM `production_jobs`;
