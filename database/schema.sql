-- CableConnect Database Schema
-- Compatible with MySQL 5.0+ through MySQL 8.0+
-- Engine: InnoDB, Charset: utf8

CREATE DATABASE IF NOT EXISTS cableconnect CHARACTER SET utf8 COLLATE utf8_general_ci;
USE cableconnect;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS platform_settings;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS complaint_assignments;
DROP TABLE IF EXISTS complaint_attachments;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS subscription_channels;
DROP TABLE IF EXISTS customer_subscriptions;
DROP TABLE IF EXISTS package_channels;
DROP TABLE IF EXISTS channel_packages;
DROP TABLE IF EXISTS channels;
DROP TABLE IF EXISTS channel_categories;
DROP TABLE IF EXISTS operator_customers;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS cable_operators;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users (All roles: customer, operator, super_admin)
CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'operator', 'super_admin') NOT NULL DEFAULT 'customer',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_mobile (mobile),
  KEY idx_users_role_active (role, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 2. Cable Operators
CREATE TABLE cable_operators (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  operator_code VARCHAR(30) NOT NULL,
  company_name VARCHAR(150) NOT NULL,
  service_area VARCHAR(150) NOT NULL,
  city VARCHAR(80) NOT NULL,
  state VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
  pincode VARCHAR(12) NOT NULL,
  gst_number VARCHAR(30) NULL,
  support_phone VARCHAR(20) NOT NULL,
  approval_status ENUM('pending', 'approved', 'rejected', 'suspended') NOT NULL DEFAULT 'pending',
  can_manage_channels TINYINT(1) NOT NULL DEFAULT 1,
  can_create_packages TINYINT(1) NOT NULL DEFAULT 1,
  can_export_reports TINYINT(1) NOT NULL DEFAULT 1,
  ncf_fee DECIMAL(10,2) NOT NULL DEFAULT 130.00,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_operator_user (user_id),
  UNIQUE KEY uq_operator_code (operator_code),
  KEY idx_operator_approval (approval_status),
  KEY idx_operator_city (city),
  CONSTRAINT fk_operator_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 3. Customers
CREATE TABLE customers (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  connection_id VARCHAR(40) NOT NULL,
  stb_number VARCHAR(60) NOT NULL,
  address_line VARCHAR(255) NOT NULL,
  area VARCHAR(100) NOT NULL,
  city VARCHAR(80) NOT NULL,
  pincode VARCHAR(12) NOT NULL,
  connection_status ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customer_user (user_id),
  UNIQUE KEY uq_customer_connection (connection_id),
  KEY idx_customer_status (connection_status),
  KEY idx_customer_area (area),
  CONSTRAINT fk_customer_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 4. Operator-Customer Mapping (Every customer belongs to a specific operator)
CREATE TABLE operator_customers (
  id INT NOT NULL AUTO_INCREMENT,
  operator_id INT NOT NULL,
  customer_id INT NOT NULL,
  assigned_at DATETIME NOT NULL,
  status ENUM('active', 'transferred', 'disconnected') NOT NULL DEFAULT 'active',
  notes VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_op_cust_customer (customer_id),
  KEY idx_op_cust_operator (operator_id, status),
  CONSTRAINT fk_op_cust_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE,
  CONSTRAINT fk_op_cust_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 5. Channel Categories
CREATE TABLE channel_categories (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cat_name (name),
  UNIQUE KEY uq_cat_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 6. Channels (Scoped to each Cable Operator)
CREATE TABLE channels (
  id INT NOT NULL AUTO_INCREMENT,
  operator_id INT NOT NULL,
  category_id INT NOT NULL,
  channel_number INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  language VARCHAR(50) NOT NULL DEFAULT 'Tamil',
  quality ENUM('SD', 'HD') NOT NULL DEFAULT 'SD',
  monthly_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  logo_url VARCHAR(255) NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_op_channel_num (operator_id, channel_number),
  KEY idx_channel_op_active (operator_id, is_active, category_id),
  CONSTRAINT fk_channel_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE,
  CONSTRAINT fk_channel_category FOREIGN KEY (category_id) REFERENCES channel_categories (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 7. Channel Packages
CREATE TABLE channel_packages (
  id INT NOT NULL AUTO_INCREMENT,
  operator_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  package_price DECIMAL(10,2) NOT NULL,
  badge_text VARCHAR(40) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pkg_operator_active (operator_id, is_active),
  CONSTRAINT fk_pkg_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 8. Package Channels
CREATE TABLE package_channels (
  id INT NOT NULL AUTO_INCREMENT,
  package_id INT NOT NULL,
  channel_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pkg_channel (package_id, channel_id),
  CONSTRAINT fk_pc_package FOREIGN KEY (package_id) REFERENCES channel_packages (id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 9. Customer Subscriptions
CREATE TABLE customer_subscriptions (
  id INT NOT NULL AUTO_INCREMENT,
  customer_id INT NOT NULL,
  operator_id INT NOT NULL,
  package_id INT NULL,
  billing_cycle_days INT NOT NULL DEFAULT 30,
  channels_subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  package_subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ncf_fee DECIMAL(10,2) NOT NULL DEFAULT 130.00,
  tax_percent DECIMAL(5,2) NOT NULL DEFAULT 18.00,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status ENUM('draft', 'pending_payment', 'pending_activation', 'active', 'expired', 'suspended') NOT NULL DEFAULT 'draft',
  payment_status ENUM('unpaid', 'pending', 'paid', 'failed') NOT NULL DEFAULT 'unpaid',
  activation_status ENUM('not_requested', 'pending_operator_confirmation', 'cas_queued', 'activated', 'failed') NOT NULL DEFAULT 'not_requested',
  cas_reference_id VARCHAR(80) NULL,
  activated_by INT NULL,
  activated_at DATETIME NULL,
  activation_notes VARCHAR(255) NULL,
  validity_start DATE NULL,
  validity_end DATE NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sub_customer_status (customer_id, status),
  KEY idx_sub_operator_activation (operator_id, status, activation_status),
  CONSTRAINT fk_sub_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_package FOREIGN KEY (package_id) REFERENCES channel_packages (id) ON DELETE SET NULL,
  CONSTRAINT fk_sub_activated_by FOREIGN KEY (activated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 10. Subscription Channels (Duplicate prevention via UNIQUE constraint)
CREATE TABLE subscription_channels (
  id INT NOT NULL AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  channel_id INT NOT NULL,
  source_type ENUM('individual', 'package') NOT NULL DEFAULT 'individual',
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sub_channel (subscription_id, channel_id),
  CONSTRAINT fk_sc_subscription FOREIGN KEY (subscription_id) REFERENCES customer_subscriptions (id) ON DELETE CASCADE,
  CONSTRAINT fk_sc_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 11. Payments
CREATE TABLE payments (
  id INT NOT NULL AUTO_INCREMENT,
  transaction_ref VARCHAR(60) NOT NULL,
  subscription_id INT NOT NULL,
  customer_id INT NOT NULL,
  operator_id INT NOT NULL,
  razorpay_order_id VARCHAR(100) NOT NULL,
  razorpay_payment_id VARCHAR(100) NULL,
  razorpay_signature VARCHAR(255) NULL,
  payment_method VARCHAR(40) NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  status ENUM('created', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'created',
  receipt_number VARCHAR(60) NULL,
  paid_at DATETIME NULL,
  gateway_mode ENUM('razorpay_live_test', 'sandbox_simulator') NOT NULL DEFAULT 'sandbox_simulator',
  snapshot_json TEXT NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_tx_ref (transaction_ref),
  UNIQUE KEY uq_payment_order_id (razorpay_order_id),
  UNIQUE KEY uq_payment_rzp_id (razorpay_payment_id),
  UNIQUE KEY uq_payment_receipt (receipt_number),
  KEY idx_payment_customer (customer_id, status),
  KEY idx_payment_operator (operator_id, status, paid_at),
  CONSTRAINT fk_pay_subscription FOREIGN KEY (subscription_id) REFERENCES customer_subscriptions (id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 12. Complaints
CREATE TABLE complaints (
  id INT NOT NULL AUTO_INCREMENT,
  tracking_id VARCHAR(40) NOT NULL,
  customer_id INT NOT NULL,
  operator_id INT NOT NULL,
  category ENUM('No Signal', 'Channels Not Working', 'Selected Channel Missing', 'Poor Picture Quality', 'Set-top Box Problem', 'Payment Issue', 'Other Technical Issues') NOT NULL,
  subject VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium',
  status ENUM('Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed') NOT NULL DEFAULT 'Submitted',
  operator_reply TEXT NULL,
  resolution_notes TEXT NULL,
  resolved_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_complaint_tracking (tracking_id),
  KEY idx_complaint_operator (operator_id, status),
  KEY idx_complaint_customer (customer_id, status),
  CONSTRAINT fk_cmp_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE,
  CONSTRAINT fk_cmp_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 13. Complaint Attachments
CREATE TABLE complaint_attachments (
  id INT NOT NULL AUTO_INCREMENT,
  complaint_id INT NOT NULL,
  file_name VARCHAR(180) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  file_size INT NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cmp_att_complaint (complaint_id),
  CONSTRAINT fk_cmp_att_complaint FOREIGN KEY (complaint_id) REFERENCES complaints (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 14. Complaint Assignments (Field Technicians)
CREATE TABLE complaint_assignments (
  id INT NOT NULL AUTO_INCREMENT,
  complaint_id INT NOT NULL,
  operator_id INT NOT NULL,
  technician_name VARCHAR(120) NOT NULL,
  technician_phone VARCHAR(20) NOT NULL,
  visit_scheduled_at DATETIME NULL,
  assignment_notes VARCHAR(255) NULL,
  status ENUM('assigned', 'en_route', 'completed', 'cancelled') NOT NULL DEFAULT 'assigned',
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cmp_assign_complaint (complaint_id),
  KEY idx_cmp_assign_operator (operator_id, status),
  CONSTRAINT fk_cmp_assign_complaint FOREIGN KEY (complaint_id) REFERENCES complaints (id) ON DELETE CASCADE,
  CONSTRAINT fk_cmp_assign_operator FOREIGN KEY (operator_id) REFERENCES cable_operators (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 15. Notifications
CREATE TABLE notifications (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('payment', 'subscription', 'complaint', 'system') NOT NULL DEFAULT 'system',
  channel ENUM('in_app', 'email', 'sms') NOT NULL DEFAULT 'in_app',
  delivery_status ENUM('queued', 'sent', 'failed') NOT NULL DEFAULT 'sent',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  related_entity_type VARCHAR(50) NULL,
  related_entity_id INT NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user_read (user_id, is_read),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 16. Platform Settings (Super Admin)
CREATE TABLE platform_settings (
  id INT NOT NULL AUTO_INCREMENT,
  setting_key VARCHAR(80) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  description VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_setting_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- 17. Password Reset Tokens
CREATE TABLE password_reset_tokens (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_prt_user (user_id),
  CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
