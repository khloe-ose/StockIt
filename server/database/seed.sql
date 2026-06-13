USE stockit;

INSERT INTO users (name, email, password, role, status) VALUES
('Khloe Oseña', 'admin@stockit.local', '$2a$10$5BwxeEV6YERxH6UdPS1e1uzji6ogJvhH.pa0.HYgd4Q6LgEUb2lHG', 'Admin', 'Active'),
('Doug Oseña', 'manager@stockit.local', '$2a$10$5BwxeEV6YERxH6UdPS1e1uzji6ogJvhH.pa0.HYgd4Q6LgEUb2lHG', 'Inventory Manager', 'Active'),
('Peach Oseña', 'staff@stockit.local', '$2a$10$5BwxeEV6YERxH6UdPS1e1uzji6ogJvhH.pa0.HYgd4Q6LgEUb2lHG', 'Staff', 'Active'),
('Winnie Oseña', 'rina.staff@stockit.local', '$2a$10$5BwxeEV6YERxH6UdPS1e1uzji6ogJvhH.pa0.HYgd4Q6LgEUb2lHG', 'Staff', 'Active');

INSERT INTO categories (name, description) VALUES
('Laptops', 'Portable computers assigned to staff, labs, and events.'),
('Networking', 'Routers, switches, access points, and network tools.'),
('Audio Visual', 'Projectors, microphones, cameras, and presentation kits.'),
('Furniture', 'Office chairs, desks, storage cabinets, and fixtures.'),
('Peripherals', 'Keyboards, monitors, mice, docks, and adapters.');

INSERT INTO locations (name, building, room, description) VALUES
('IT Storage', 'Main Building', 'IT-102', 'Secured stock room for IT assets.'),
('Computer Lab A', 'Academic Wing', 'LAB-201', 'Primary lab with loanable equipment.'),
('Admin Office', 'Main Building', 'ADM-010', 'Administrative office equipment.'),
('Conference Room', 'Main Building', 'CONF-300', 'Presentation and meeting assets.'),
('Maintenance Bay', 'Service Annex', 'SVC-011', 'Repair and inspection area.');

INSERT INTO assets
  (asset_name, asset_tag, category_id, location_id, description, quantity, status, asset_condition, date_added)
VALUES
('Dell Latitude 5440', 'STK-LAP-0001', 1, 1, 'Business laptop with charger and sleeve.', 5, 'Available', 'Good', DATE_SUB(CURRENT_DATE, INTERVAL 90 DAY)),
('MacBook Air M2', 'STK-LAP-0002', 1, 1, 'Design team loaner laptop.', 2, 'Borrowed', 'Good', DATE_SUB(CURRENT_DATE, INTERVAL 75 DAY)),
('Epson EB-X49 Projector', 'STK-AV-0001', 3, 4, 'Conference projector with HDMI cable.', 1, 'Available', 'Fair', DATE_SUB(CURRENT_DATE, INTERVAL 120 DAY)),
('Cisco Catalyst Switch 24 Port', 'STK-NET-0001', 2, 1, 'Managed switch for network deployments.', 3, 'Available', 'New', DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY)),
('Logitech Rally Mic Pod', 'STK-AV-0002', 3, 4, 'Extension microphone for hybrid meetings.', 1, 'Under Maintenance', 'Damaged', DATE_SUB(CURRENT_DATE, INTERVAL 35 DAY)),
('Adjustable Office Chair', 'STK-FUR-0001', 4, 3, 'Ergonomic office chair with lumbar support.', 8, 'Available', 'Good', DATE_SUB(CURRENT_DATE, INTERVAL 200 DAY)),
('Dell USB-C Dock', 'STK-PER-0001', 5, 2, 'USB-C docking station for lab laptops.', 2, 'Available', 'Good', DATE_SUB(CURRENT_DATE, INTERVAL 15 DAY)),
('HP 24-inch Monitor', 'STK-PER-0002', 5, 2, 'External monitor for temporary workstations.', 0, 'Retired', 'Damaged', DATE_SUB(CURRENT_DATE, INTERVAL 320 DAY));

INSERT INTO borrow_requests
  (asset_id, user_id, purpose, borrow_date, expected_return_date, actual_return_date, status, reviewed_by, reviewed_at)
VALUES
(2, 3, 'Use for student orientation presentation materials.', DATE_SUB(CURRENT_DATE, INTERVAL 12 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 2 DAY), NULL, 'Approved', 2, DATE_SUB(NOW(), INTERVAL 11 DAY)),
(3, 4, 'Department town hall presentation setup.', DATE_ADD(CURRENT_DATE, INTERVAL 1 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 3 DAY), NULL, 'Pending', NULL, NULL),
(7, 3, 'Temporary workstation setup for training.', DATE_SUB(CURRENT_DATE, INTERVAL 20 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 15 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 15 DAY), 'Returned', 2, DATE_SUB(NOW(), INTERVAL 19 DAY)),
(4, 4, 'Network simulation activity for class.', DATE_SUB(CURRENT_DATE, INTERVAL 5 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY), NULL, 'Rejected', 2, DATE_SUB(NOW(), INTERVAL 4 DAY));

INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES
(1, 'CREATE_ASSET', 'assets', 1, JSON_OBJECT('asset_tag', 'STK-LAP-0001'), '127.0.0.1'),
(2, 'APPROVE_BORROW', 'borrow_requests', 1, JSON_OBJECT('asset_id', 2), '127.0.0.1'),
(2, 'RETURN_ASSET', 'borrow_requests', 3, JSON_OBJECT('asset_id', 7), '127.0.0.1'),
(1, 'CREATE_CATEGORY', 'categories', 5, JSON_OBJECT('name', 'Peripherals'), '127.0.0.1');
