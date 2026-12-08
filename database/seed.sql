-- CableConnect Demo Seed Data
-- Demo Password for all accounts: Demo@123
-- Bcrypt Hash: $2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW

USE cableconnect;

-- Platform Settings
INSERT INTO platform_settings (setting_key, setting_value, description, created_at) VALUES
('platform_name', 'CableConnect', 'Platform display name', NOW()),
('gst_percent', '18', 'Applicable GST percentage on cable TV subscriptions', NOW()),
('default_ncf_fee', '130.00', 'Default Network Capacity Fee (INR)', NOW()),
('cas_mode', 'manual_operator_confirmation', 'Set-Top Box activation workflow mode', NOW()),
('support_email', 'support@cableconnect.in', 'Platform support email', NOW());

-- 9 Required Channel Categories
INSERT INTO channel_categories (id, name, slug, description, display_order, created_at) VALUES
(1, 'Tamil Entertainment', 'tamil-entertainment', 'Top Tamil general entertainment & serials', 1, NOW()),
(2, 'Tamil News', 'tamil-news', '24x7 regional Tamil news and current affairs', 2, NOW()),
(3, 'Tamil Movies', 'tamil-movies', 'Blockbuster Kollywood & classic Tamil cinema', 3, NOW()),
(4, 'Sports', 'sports', 'Live cricket, football, kabaddi & athletics', 4, NOW()),
(5, 'Kids', 'kids', 'Cartoons, animation & educational shows', 5, NOW()),
(6, 'English Entertainment', 'english-entertainment', 'International series, lifestyle & Hollywood', 6, NOW()),
(7, 'Hindi Entertainment', 'hindi-entertainment', 'Popular Hindi drama, reality & cinema', 7, NOW()),
(8, 'Music', 'music', 'Non-stop Tamil, Hindi & international hits', 8, NOW()),
(9, 'Religious', 'religious', 'Devotional, spiritual & cultural broadcasts', 9, NOW());

-- Users (IDs 1..8)
INSERT INTO users (id, full_name, email, mobile, password_hash, role, is_active, last_login_at, created_at) VALUES
(1, 'Vikramaditya Rao', 'admin@cableconnect.in', '9800000001', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'super_admin', 1, NOW(), NOW()),
(2, 'Senthil Nathan', 'operator@cableconnect.in', '9840112233', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'operator', 1, NOW(), NOW()),
(3, 'Muthu Pandian', 'madurai.cable@cableconnect.in', '9842233445', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'operator', 1, NOW(), NOW()),
(4, 'Prakash Krishnan', 'coimbatore.net@cableconnect.in', '9843344556', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'operator', 1, NULL, NOW()),
(5, 'Arjun Kumar', 'customer@cableconnect.in', '9840556677', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'customer', 1, NOW(), NOW()),
(6, 'Priya Sundaram', 'priya@cableconnect.in', '9840667788', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'customer', 1, NOW(), NOW()),
(7, 'Karthik Raja', 'karthik@cableconnect.in', '9840778899', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'customer', 1, NOW(), NOW()),
(8, 'Meenakshi Iyer', 'meena@cableconnect.in', '9842889900', '$2a$10$/XMu5R.6gpRQ2kDUdO6/buUjasrfnCDRMsKwo3zX4P17HZHdOqPtW', 'customer', 1, NOW(), NOW());

-- Cable Operators (IDs 1..3)
INSERT INTO cable_operators (id, user_id, operator_code, company_name, service_area, city, state, pincode, gst_number, support_phone, approval_status, can_manage_channels, can_create_packages, can_export_reports, ncf_fee, created_at) VALUES
(1, 2, 'OP-26KAV01', 'Kaveri Digital Cable Network', 'Anna Nagar & Kilpauk', 'Chennai', 'Tamil Nadu', '600040', '33AAACK1234F1Z5', '9840112233', 'approved', 1, 1, 1, 130.00, NOW()),
(2, 3, 'OP-26PAN02', 'Pandian Fiber & Cable', 'KK Nagar & Tallakulam', 'Madurai', 'Tamil Nadu', '625020', '33AAACP5678G1Z2', '9842233445', 'approved', 1, 1, 1, 120.00, NOW()),
(3, 4, 'OP-26KOV03', 'Kovai Vision Digital', 'RS Puram & Gandhipuram', 'Coimbatore', 'Tamil Nadu', '641002', '33AAACK9012H1Z8', '9843344556', 'pending', 1, 1, 1, 130.00, NOW());

-- Customers (IDs 1..4)
INSERT INTO customers (id, user_id, connection_id, stb_number, address_line, area, city, pincode, connection_status, created_at) VALUES
(1, 5, 'CONN-26A1B2', 'STB-KAV-901122', '42, 2nd Avenue, Anna Nagar East', 'Anna Nagar', 'Chennai', '600102', 'active', NOW()),
(2, 6, 'CONN-26C3D4', 'STB-KAV-901185', '18, Park Road, Kilpauk', 'Kilpauk', 'Chennai', '600010', 'active', NOW()),
(3, 7, 'CONN-26E5F6', 'STB-KAV-901240', '7B, Shanthi Colony, Anna Nagar', 'Anna Nagar', 'Chennai', '600040', 'active', NOW()),
(4, 8, 'CONN-26G7H8', 'STB-PAN-554411', '14, Lake View Road, KK Nagar', 'KK Nagar', 'Madurai', '625020', 'active', NOW());

-- Operator-Customer Mappings
INSERT INTO operator_customers (operator_id, customer_id, assigned_at, status, notes, created_at) VALUES
(1, 1, DATE_SUB(NOW(), INTERVAL 90 DAY), 'active', 'Primary residential HD connection', NOW()),
(1, 2, DATE_SUB(NOW(), INTERVAL 60 DAY), 'active', 'Monthly digital package', NOW()),
(1, 3, DATE_SUB(NOW(), INTERVAL 35 DAY), 'active', 'Standard connection', NOW()),
(2, 4, DATE_SUB(NOW(), INTERVAL 45 DAY), 'active', 'Madurai zone connection', NOW());

-- Channels for Operator 1 (Kaveri Digital Cable Network) - IDs 1..22
INSERT INTO channels (id, operator_id, category_id, channel_number, name, language, quality, monthly_price, logo_url, description, is_active, created_at) VALUES
(1, 1, 1, 101, 'Sun TV HD', 'Tamil', 'HD', 22.00, NULL, 'Flagship Tamil family entertainment channel', 1, NOW()),
(2, 1, 1, 102, 'Star Vijay HD', 'Tamil', 'HD', 22.00, NULL, 'Popular Tamil shows, reality & fiction', 1, NOW()),
(3, 1, 1, 103, 'Zee Tamil HD', 'Tamil', 'HD', 19.00, NULL, 'Tamil family dramas and weekend specials', 1, NOW()),
(4, 1, 1, 104, 'Colors Tamil', 'Tamil', 'SD', 10.00, NULL, 'Vibrant Tamil entertainment network', 1, NOW()),
(5, 1, 2, 201, 'Puthiya Thalaimurai', 'Tamil', 'SD', 2.00, NULL, '24x7 independent Tamil news', 1, NOW()),
(6, 1, 2, 202, 'Polimer News', 'Tamil', 'SD', 1.50, NULL, 'Breaking news and regional coverage', 1, NOW()),
(7, 1, 2, 203, 'Sun News', 'Tamil', 'SD', 2.00, NULL, 'Live Tamil news bulletins', 1, NOW()),
(8, 1, 3, 301, 'KTV HD', 'Tamil', 'HD', 18.00, NULL, 'Non-stop Tamil blockbuster movies', 1, NOW()),
(9, 1, 3, 302, 'Vijay Super', 'Tamil', 'SD', 12.00, NULL, 'Tamil action and comedy cinema', 1, NOW()),
(10, 1, 3, 303, 'Zee Thirai', 'Tamil', 'SD', 10.00, NULL, '24-hour Tamil movie channel', 1, NOW()),
(11, 1, 4, 401, 'Star Sports 1 Tamil', 'Tamil', 'SD', 19.00, NULL, 'Live cricket & ISL with Tamil commentary', 1, NOW()),
(12, 1, 4, 402, 'Star Sports 1 HD', 'English', 'HD', 25.00, NULL, 'International cricket & premier leagues in HD', 1, NOW()),
(13, 1, 4, 403, 'Sony Sports Ten 1', 'English', 'HD', 20.00, NULL, 'WWE, Champions League & Tennis', 1, NOW()),
(14, 1, 5, 501, 'Chutti TV', 'Tamil', 'SD', 6.00, NULL, 'Tamil kids cartoons and fun shows', 1, NOW()),
(15, 1, 5, 502, 'Cartoon Network', 'English', 'SD', 8.00, NULL, 'Classic & modern animated series', 1, NOW()),
(16, 1, 5, 503, 'Pogo', 'Hindi', 'SD', 6.00, NULL, 'Kids comedy and adventure', 1, NOW()),
(17, 1, 6, 601, 'Star Movies HD', 'English', 'HD', 18.00, NULL, 'Hollywood blockbusters in HD', 1, NOW()),
(18, 1, 6, 602, 'Comedy Central', 'English', 'SD', 10.00, NULL, 'Popular English sitcoms', 1, NOW()),
(19, 1, 7, 701, 'Star Plus HD', 'Hindi', 'HD', 22.00, NULL, 'Top Hindi drama series', 1, NOW()),
(20, 1, 7, 702, 'Sony Entertainment', 'Hindi', 'SD', 19.00, NULL, 'Hindi reality shows and dramas', 1, NOW()),
(21, 1, 8, 801, 'Sun Music', 'Tamil', 'SD', 6.00, NULL, 'Latest Kollywood hits & chartbusters', 1, NOW()),
(22, 1, 9, 901, 'SVBC Tirumala', 'Tamil', 'SD', 1.00, NULL, 'Devotional broadcasts & temple events', 1, NOW());

-- Channels for Operator 2 (Pandian Fiber & Cable) - IDs 23..26
INSERT INTO channels (id, operator_id, category_id, channel_number, name, language, quality, monthly_price, logo_url, description, is_active, created_at) VALUES
(23, 2, 1, 101, 'Sun TV SD', 'Tamil', 'SD', 19.00, NULL, 'Tamil entertainment flagship', 1, NOW()),
(24, 2, 2, 201, 'Thanthi TV', 'Tamil', 'SD', 2.00, NULL, 'Tamil news & debates', 1, NOW()),
(25, 2, 3, 301, 'KTV SD', 'Tamil', 'SD', 14.00, NULL, 'Tamil movies 24x7', 1, NOW()),
(26, 2, 4, 401, 'Star Sports 1 Tamil', 'Tamil', 'SD', 19.00, NULL, 'Live sports in Tamil', 1, NOW());

-- Channel Packages for Operator 1 (IDs 1..3)
INSERT INTO channel_packages (id, operator_id, name, description, package_price, badge_text, is_active, created_at) VALUES
(1, 1, 'Tamil Family HD Value Pack', 'Sun TV HD, Star Vijay HD, Zee Tamil HD, KTV HD, Puthiya Thalaimurai & Sun Music', 79.00, 'Most Popular', 1, NOW()),
(2, 1, 'Sports & Cinema Blast', 'Star Sports 1 Tamil, Star Sports 1 HD, KTV HD, Star Movies HD', 69.00, 'Best Value', 1, NOW()),
(3, 1, 'Kids & Infotainment Pack', 'Chutti TV, Cartoon Network, Pogo & Comedy Central', 24.00, 'Family Choice', 1, NOW());

-- Package Channels
INSERT INTO package_channels (package_id, channel_id, created_at) VALUES
(1, 1, NOW()), (1, 2, NOW()), (1, 3, NOW()), (1, 5, NOW()), (1, 8, NOW()), (1, 21, NOW()),
(2, 8, NOW()), (2, 11, NOW()), (2, 12, NOW()), (2, 17, NOW()),
(3, 14, NOW()), (3, 15, NOW()), (3, 16, NOW()), (3, 18, NOW());

-- Subscriptions
-- Sub 1: Customer 1 (Arjun) - Active & Activated
INSERT INTO customer_subscriptions (id, customer_id, operator_id, package_id, billing_cycle_days, channels_subtotal, package_subtotal, ncf_fee, tax_percent, tax_amount, total_amount, status, payment_status, activation_status, cas_reference_id, activated_by, activated_at, activation_notes, validity_start, validity_end, created_at) VALUES
(1, 1, 1, 1, 30, 19.00, 79.00, 130.00, 18.00, 41.04, 269.04, 'active', 'paid', 'activated', 'CAS-ACT-269901A', 2, DATE_SUB(NOW(), INTERVAL 10 DAY), 'Activated on STB-KAV-901122 headend', DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 20 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY)),
-- Sub 2: Customer 2 (Priya) - Paid, Pending Operator STB Activation
(2, 2, 1, 2, 30, 22.00, 69.00, 130.00, 18.00, 39.78, 260.78, 'pending_activation', 'paid', 'pending_operator_confirmation', 'CAS-268812B', NULL, NULL, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY)),
-- Sub 3: Customer 3 (Karthik) - Pending Payment
(3, 3, 1, NULL, 30, 43.00, 0.00, 130.00, 18.00, 31.14, 204.14, 'pending_payment', 'unpaid', 'not_requested', NULL, NULL, NULL, NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY)),
-- Sub 4: Customer 1 historical paid sub (previous month)
(4, 1, 1, 1, 30, 0.00, 79.00, 130.00, 18.00, 37.62, 246.62, 'expired', 'paid', 'activated', 'CAS-ACT-261001Z', 2, DATE_SUB(NOW(), INTERVAL 40 DAY), 'Previous billing cycle', DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 11 DAY), DATE_SUB(NOW(), INTERVAL 40 DAY));

-- Subscription Channels
INSERT INTO subscription_channels (subscription_id, channel_id, source_type, unit_price, created_at) VALUES
(1, 1, 'package', 0.00, NOW()), (1, 2, 'package', 0.00, NOW()), (1, 3, 'package', 0.00, NOW()),
(1, 5, 'package', 0.00, NOW()), (1, 8, 'package', 0.00, NOW()), (1, 21, 'package', 0.00, NOW()),
(1, 11, 'individual', 19.00, NOW()),
(2, 8, 'package', 0.00, NOW()), (2, 11, 'package', 0.00, NOW()), (2, 12, 'package', 0.00, NOW()), (2, 17, 'package', 0.00, NOW()),
(2, 1, 'individual', 22.00, NOW()),
(3, 1, 'individual', 22.00, NOW()), (3, 11, 'individual', 19.00, NOW()), (3, 5, 'individual', 2.00, NOW()),
(4, 1, 'package', 0.00, NOW()), (4, 2, 'package', 0.00, NOW()), (4, 3, 'package', 0.00, NOW()), (4, 5, 'package', 0.00, NOW()), (4, 8, 'package', 0.00, NOW()), (4, 21, 'package', 0.00, NOW());

-- Payments (Multi-month history for analytics + PDF receipts)
INSERT INTO payments (transaction_ref, subscription_id, customer_id, operator_id, razorpay_order_id, razorpay_payment_id, razorpay_signature, payment_method, amount, currency, status, receipt_number, paid_at, gateway_mode, created_at) VALUES
('TXN-26PREV01', 4, 1, 1, 'order_demo_prev_01', 'pay_demo_prev_01', 'demo_sig_prev_01', 'UPI (GPay)', 246.62, 'INR', 'paid', 'RCPT-2600101', DATE_SUB(NOW(), INTERVAL 40 DAY), 'sandbox_simulator', DATE_SUB(NOW(), INTERVAL 40 DAY)),
('TXN-26CURR01', 1, 1, 1, 'order_demo_curr_01', 'pay_demo_curr_01', 'demo_sig_curr_01', 'UPI (PhonePe)', 269.04, 'INR', 'paid', 'RCPT-2600201', DATE_SUB(NOW(), INTERVAL 10 DAY), 'sandbox_simulator', DATE_SUB(NOW(), INTERVAL 10 DAY)),
('TXN-26CURR02', 2, 2, 1, 'order_demo_curr_02', 'pay_demo_curr_02', 'demo_sig_curr_02', 'Visa Debit Card', 260.78, 'INR', 'paid', 'RCPT-2600202', DATE_SUB(NOW(), INTERVAL 1 DAY), 'sandbox_simulator', DATE_SUB(NOW(), INTERVAL 1 DAY));

-- Complaints
INSERT INTO complaints (id, tracking_id, customer_id, operator_id, category, subject, description, priority, status, operator_reply, resolution_notes, resolved_at, created_at) VALUES
(1, 'TKT-26AA101', 1, 1, 'Poor Picture Quality', 'Pixelation on HD Sports channels during evening', 'Star Sports 1 HD and Sun TV HD show intermittent macro-blocking between 7 PM and 9 PM.', 'medium', 'In Progress', 'We have scheduled a signal strength check at your junction box today evening.', NULL, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 'TKT-26AA102', 1, 1, 'Set-top Box Problem', 'Remote sensor unresponsive on STB', 'Set-top box front IR receiver was not responding properly.', 'low', 'Resolved', 'Replaced IR sensor cable and tested STB.', 'Technician verified signal at -5 dBmV and replaced IR module.', DATE_SUB(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 18 DAY)),
(3, 'TKT-26BB201', 2, 1, 'No Signal', 'E48-32 No Signal error after rain', 'Signal dropped to 0% after heavy evening rain in Kilpauk.', 'high', 'Submitted', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 6 HOUR));

-- Complaint Assignments
INSERT INTO complaint_assignments (complaint_id, operator_id, technician_name, technician_phone, visit_scheduled_at, assignment_notes, status, created_at) VALUES
(1, 1, 'Ramesh Velu', '9840991122', DATE_ADD(NOW(), INTERVAL 4 HOUR), 'Carry optical power meter & RG6 connectors', 'assigned', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 1, 'Dinesh Babu', '9840993344', DATE_SUB(NOW(), INTERVAL 16 DAY), 'Completed IR sensor replacement', 'completed', DATE_SUB(NOW(), INTERVAL 17 DAY));

-- Notifications
INSERT INTO notifications (user_id, title, message, type, channel, delivery_status, is_read, related_entity_type, related_entity_id, created_at) VALUES
(5, 'Complaint TKT-26AA101 Updated: In Progress', 'Technician Ramesh Velu has been assigned to check signal levels at your junction box.', 'complaint', 'in_app', 'sent', 0, 'complaint', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(5, 'Set-Top Box Channels Activated!', 'Your Tamil Family HD Value Pack + Star Sports 1 Tamil plan is active on STB-KAV-901122.', 'subscription', 'in_app', 'sent', 1, 'subscription', 1, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(2, 'New Payment & STB Activation Required', 'Priya Sundaram (CONN-26C3D4) paid INR 260.78. Please activate STB-KAV-901185.', 'subscription', 'in_app', 'sent', 0, 'subscription', 2, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'New Complaint TKT-26BB201 (No Signal)', 'Connection CONN-26C3D4 reported: E48-32 No Signal error after rain.', 'complaint', 'in_app', 'sent', 0, 'complaint', 3, DATE_SUB(NOW(), INTERVAL 6 HOUR));
