-- SafeCity AI Demonstration Seed Data (Patna, Bihar)
-- Note: All sample records are clearly labelled as demonstration data for testing and evaluation.

-- Demo Password for all seed users is: password123
-- Hash: $2y$10$R6.d9kIYSOimo7lJ54598urEOOo3lmuMvdgR9kSIItKSUM4MAqnpa

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `phone`, `emergency_contact_name`, `emergency_contact_phone`) VALUES
(1, 'Priya Sharma (Demo Citizen)', 'citizen@safecity.org', '$2y$10$R6.d9kIYSOimo7lJ54598urEOOo3lmuMvdgR9kSIItKSUM4MAqnpa', 'citizen', '+91 98765 43210', '', ''),
(2, 'Inspector Rajesh Varma (Demo Officer)', 'officer@safecity.org', '$2y$10$R6.d9kIYSOimo7lJ54598urEOOo3lmuMvdgR9kSIItKSUM4MAqnpa', 'officer', '+91 98765 43211', 'Control Room', '112'),
(3, 'Admin User', 'admin@safecity.org', '$2y$10$R6.d9kIYSOimo7lJ54598urEOOo3lmuMvdgR9kSIItKSUM4MAqnpa', 'admin', '+91 98765 43212', 'Operations Desk', '112');

-- Route Segments in Patna: Route A (Fraser Road Corridor) and Route B (Bailey / Boring Road Corridor)
INSERT INTO `route_segments` (`id`, `route_name`, `segment_name`, `start_lat`, `start_lng`, `end_lat`, `end_lng`, `distance_km`, `lighting_factor`, `crowd_factor`, `incident_factor`, `help_access_factor`, `time_factor`, `road_condition_factor`, `community_signal_factor`, `baseline_lighting`, `baseline_road_condition`, `recalculation_reason`) VALUES
(1, 'Route A', 'Patna Junction - Dakbunglow Crossing', 25.60220000, 85.13760000, 25.60850000, 85.13920000, 0.72, 85.00, 82.00, 84.00, 90.00, 85.00, 80.00, 80.00, 85.00, 80.00, 'Main transit corridor via Patna Junction plaza'),
(2, 'Route A', 'Dakbunglow - Fraser Road', 25.60850000, 85.13920000, 25.61450000, 85.14150000, 0.71, 82.00, 78.00, 80.00, 88.00, 85.00, 74.00, 80.00, 82.00, 74.00, 'Active commercial road with police kiosks'),
(3, 'Route A', 'Fraser Road - Gandhi Maidan', 25.61450000, 85.14150000, 25.61960000, 85.14460000, 0.65, 86.00, 80.00, 86.00, 92.00, 85.00, 82.00, 84.00, 86.00, 82.00, 'Near Gandhi Maidan Police Station and Maurya Lok'),
(4, 'Route B', 'Patna Junction - Income Tax Golambar (Bailey Rd)', 25.60220000, 85.13760000, 25.60650000, 85.12550000, 1.31, 62.00, 62.00, 65.00, 68.00, 85.00, 66.00, 58.00, 80.00, 80.00, 'Reported streetlight outage near Income Tax Golambar'),
(5, 'Route B', 'Bailey Road - Boring Road Crossing', 25.60650000, 85.12550000, 25.61190000, 85.11900000, 0.89, 64.00, 70.00, 64.00, 66.00, 85.00, 58.00, 52.00, 80.00, 78.00, 'Active pothole report near Boring Road Crossing'),
(6, 'Route B', 'Boring Road - Gandhi Maidan Link', 25.61190000, 85.11900000, 25.61960000, 85.14460000, 2.71, 76.00, 68.00, 76.00, 74.00, 85.00, 76.00, 68.00, 82.00, 80.00, 'Link corridor connecting Boring Road to Gandhi Maidan');

-- Civic Complaints (Patna, Bihar)
INSERT INTO `complaints` (`id`, `complaint_code`, `user_id`, `category`, `title`, `description`, `latitude`, `longitude`, `address`, `severity`, `priority_score`, `priority_level`, `photo_path`, `status`, `department`, `assigned_officer_id`, `associated_segment_id`) VALUES
(1, 'SC-2026-1001', 1, 'pothole', 'Deep asphalt pothole near Boring Road Crossing', 'Large pothole across the left lane approximately 1.5 feet wide and 5 inches deep near Sri Krishna Puri turn. Skid risk for two-wheelers at night.', 25.61190000, 85.11900000, 'Boring Road Crossing, Patna', 4, 85, 'High', 'assets/demo_pothole.jpg', 'in_progress', 'Roads & Infrastructure', 2, 5),
(2, 'SC-2026-1002', 1, 'broken_streetlight', 'Consecutive streetlights non-functional on Bailey Road', 'Three continuous municipal streetlights are dead near Income Tax Golambar creating a dark 200m stretch after 7:30 PM.', 25.60680000, 85.12580000, 'Bailey Road near Income Tax Golambar, Patna', 4, 82, 'High', 'assets/demo_streetlight.jpg', 'pending', 'Electrical & Public Lighting', 2, 4),
(3, 'SC-2026-1003', 1, 'waterlogging', 'Severe waterlogging near Dakbunglow Crossing', 'Drainage grate blocked by debris causing ankle-deep waterlogging along the edge of Dakbunglow Crossing after showers.', 25.60900000, 85.13940000, 'Dakbunglow Crossing, Fraser Road, Patna', 3, 65, 'Medium', 'assets/demo_waterlogging.jpg', 'in_progress', 'Stormwater & Drainage', 2, 2),
(4, 'SC-2026-1004', 1, 'garbage', 'Garbage accumulation near Patna Junction North Plaza', 'Overflowing community waste container spilling onto the pedestrian walking path near Patna Junction North Market.', 25.60320000, 85.13800000, 'Patna Junction North Market Square, Patna', 2, 45, 'Low', 'assets/demo_garbage.jpg', 'fixed', 'Solid Waste Management', 2, 1),
(5, 'SC-2026-1005', 1, 'damaged_footpath', 'Broken paver blocks on Kankarbagh Main Road', 'Dislodged curb stones and broken tiles posing trip risk to pedestrians and elderly commuters.', 25.59600000, 85.15800000, 'Kankarbagh Main Road, Patna', 3, 60, 'Medium', 'assets/demo_footpath.jpg', 'in_progress', 'Roads & Infrastructure', 2, NULL),
(6, 'SC-2026-1006', 1, 'drainage', 'Missing stormwater chamber cover in Rajendra Nagar', 'Open chamber dangerous for night commuters and pedestrians near Rajendra Nagar Terminal Road. Urgent cover replacement needed.', 25.60100000, 85.16200000, 'Rajendra Nagar Terminal Road, Patna', 5, 95, 'Critical', 'assets/demo_drainage.jpg', 'pending', 'Stormwater & Drainage', 2, NULL),
(7, 'SC-2026-1007', 1, 'broken_streetlight', 'Unlit stretch on IIT Patna approach road', 'Two solar streetlights not working along the main Bihta approach road connecting to IIT Patna campus gate.', 25.53520000, 84.85140000, 'IIT Patna Approach Road, Bihta, Patna', 4, 80, 'High', 'assets/demo_streetlight.jpg', 'pending', 'Electrical & Public Lighting', 2, NULL);

-- Complaint Status History
INSERT INTO `complaint_status_history` (`id`, `complaint_id`, `changed_by_user_id`, `from_status`, `to_status`, `note`, `is_public`) VALUES
(1, 1, 1, 'submitted', 'pending', 'Complaint submitted via citizen portal with geotagged photo.', 1),
(2, 1, 2, 'pending', 'in_progress', 'Road repair gang dispatched for cold-mix bitumen patching at Boring Road.', 1),
(3, 2, 1, 'submitted', 'pending', 'Complaint submitted via citizen portal.', 1),
(4, 3, 2, 'pending', 'in_progress', 'Assigned to Stormwater Maintenance Crew #4 for de-silting at Dakbunglow.', 1),
(5, 4, 2, 'pending', 'in_progress', 'Waste clearing truck dispatched to Patna Junction North Market.', 1),
(6, 4, 2, 'in_progress', 'fixed', 'Sanitation team cleared waste and sanitized the walkway. Verified by Ward Inspector.', 1),
(7, 5, 2, 'pending', 'in_progress', 'Paver replacement work scheduled in Kankarbagh ward.', 1),
(8, 6, 1, 'submitted', 'pending', 'Critical severity flagged due to open stormwater chamber in Rajendra Nagar.', 1),
(9, 7, 1, 'submitted', 'pending', 'Reported along IIT Patna Bihta campus approach road.', 1);

-- Safe Places (Real Verified Help Points in Patna, Bihar)
INSERT INTO `safe_places` (`id`, `name`, `type`, `latitude`, `longitude`, `address`, `phone`, `open_hours`, `verified`) VALUES
(1, 'Gandhi Maidan Police Station', 'police', 25.61880000, 85.14520000, 'Fraser Road, Near Gandhi Maidan, Patna', '0612-2219222', '24/7', 1),
(2, 'PMCH — Patna Medical College & Hospital', 'hospital', 25.62080000, 85.16050000, 'Ashok Rajpath, Patna', '0612-2300343', '24/7', 1),
(3, 'Kotwali Police Station', 'police', 25.60950000, 85.13800000, 'Dakbunglow Crossing, Patna', '0612-2221122', '24/7', 1),
(4, 'Women Safety Kiosk & Pink Police Help Desk', 'women_help', 25.61350000, 85.14080000, 'Fraser Road, Near Maurya Lok, Patna', '1091 / 181', '24/7', 1),
(5, 'Patna Junction Emergency Help Desk', 'emergency_kiosk', 25.60240000, 85.13790000, 'Patna Junction Platform 1 Concourse, Patna', '139 / 112', '24/7', 1),
(6, 'AIIMS Patna', 'hospital', 25.56120000, 85.04140000, 'Phulwari Sharif, Patna', '0612-2451070', '24/7', 1),
(7, 'Lodipur Fire Station', 'fire_station', 25.61400000, 85.13100000, 'Lodipur, Patna', '101 / 0612-2222223', '24/7', 1);

-- Road Ratings (Patna, Bihar)
INSERT INTO `road_ratings` (`id`, `user_id`, `road_name`, `latitude`, `longitude`, `rating`, `lighting_rating`, `pavement_rating`, `review`) VALUES
(1, 1, 'Fraser Road / Gandhi Maidan', 25.61450000, 85.14150000, 4, 4, 4, 'Well-lit stretch with active shops and police patrol near Maurya Lok and Gandhi Maidan.'),
(2, 1, 'Bailey Road / Income Tax Golambar', 25.60650000, 85.12550000, 3, 2, 3, 'Busy road during the day, but some streetlights near the golambar stay dim at night.'),
(3, 1, 'Boring Road Crossing', 25.61190000, 85.11900000, 2, 2, 2, 'Heavy footfall, but potholes near the crossing slow down two-wheelers after dark.'),
(4, 1, 'Patna Junction Plaza', 25.60220000, 85.13760000, 4, 4, 3, 'High crowd presence and railway help desk available round the clock.'),
(5, 1, 'IIT Patna Campus Road, Bihta', 25.53520000, 84.85140000, 4, 3, 4, 'Good pavement condition, though additional solar lamps near the outer gate will help late-night commuters.');

-- Community Reports (Patna, Bihar)
INSERT INTO `community_reports` (`id`, `user_id`, `category`, `title`, `description`, `latitude`, `longitude`, `address`, `status`, `reviewed_by`, `reviewed_at`) VALUES
(1, 1, 'poor_lighting', 'Dark stretch along Bailey Road divider', 'Poor visibility near the pedestrian crossing past 8 PM due to fused lamps.', 25.60680000, 85.12580000, 'Bailey Road, Patna', 'approved', 2, CURRENT_TIMESTAMP),
(2, 1, 'isolated_area', 'Quiet lane behind Rajendra Nagar siding', 'Few open shops or street lighting past 9 PM.', 25.60120000, 85.16250000, 'Rajendra Nagar, Patna', 'approved', 2, CURRENT_TIMESTAMP);
