-- ============================================================
-- 19th Episcopal District YPD - Church Locator Database
-- Complete SQL Script: Schema + Data
-- Compatible with MySQL/MariaDB (production) and SQLite (dev)
-- ============================================================

-- ============================================================
-- SECTION 1: TABLE CREATION
-- ============================================================

DROP TABLE IF EXISTS `conference_provinces`;
DROP TABLE IF EXISTS `churches`;
DROP TABLE IF EXISTS `areas`;
DROP TABLE IF EXISTS `conferences`;

-- ----------------------------
-- Table: conferences
-- ----------------------------
CREATE TABLE `conferences` (
  `conference_id` int(11) NOT NULL AUTO_INCREMENT,
  `district_id` int(11) NOT NULL DEFAULT 19,
  `conference_name` varchar(255) NOT NULL,
  `conference_president` varchar(255) DEFAULT NULL,
  `conference_director` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`conference_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------
-- Table: areas
-- ----------------------------
CREATE TABLE `areas` (
  `area_id` int(11) NOT NULL AUTO_INCREMENT,
  `district_id` int(11) NOT NULL DEFAULT 19,
  `conference_id` int(11) DEFAULT NULL,
  `area_name` varchar(255) DEFAULT NULL,
  `area_president_name` varchar(255) DEFAULT NULL,
  `area_director_name` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`area_id`),
  FOREIGN KEY (`conference_id`) REFERENCES `conferences`(`conference_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------
-- Table: churches
-- ----------------------------
CREATE TABLE `churches` (
  `church_id` int(11) NOT NULL AUTO_INCREMENT,
  `district_id` int(11) NOT NULL DEFAULT 19,
  `conference_id` int(11) DEFAULT NULL,
  `area_id` int(11) DEFAULT NULL,
  `local_church_name` varchar(255) NOT NULL,
  `local_church_president_name` varchar(255) DEFAULT NULL,
  `local_church_director_name` varchar(255) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`church_id`),
  FOREIGN KEY (`conference_id`) REFERENCES `conferences`(`conference_id`),
  FOREIGN KEY (`area_id`) REFERENCES `areas`(`area_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------
-- Table: conference_provinces
-- Maps conferences to the South African provinces they cover
-- ----------------------------
CREATE TABLE `conference_provinces` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `conference_id` int(11) NOT NULL,
  `province` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`conference_id`) REFERENCES `conferences`(`conference_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- SECTION 2: DATA INSERTION
-- ============================================================

-- ============================================================
-- 2.1 CONFERENCES (5 conferences in the 19th Episcopal District)
-- ============================================================

INSERT INTO `conferences` (`conference_id`, `district_id`, `conference_name`, `conference_president`, `conference_director`, `created_at`) VALUES
(1, 19, 'Natal Conference', 'Bishop E. Baloyi', 'Rev. A. Setshedi', '2026-08-12 09:25:07'),
(2, 19, 'West Conference', 'Bishop T. Mahlangu', 'Rev. P. Radebe', '2026-08-12 09:25:07'),
(3, 19, 'Orangia Conference', 'Bishop L. Khoza', 'Rev. N. Buthelezi', '2026-08-12 09:25:07'),
(4, 19, 'Mangena Maake Mokone Memorial Conference', 'Neo Mannya', 'YV', '2026-08-12 09:25:07'),
(5, 19, 'East Conference', 'Bishop J. Mokoena', 'Rev. S. Dube', '2026-08-12 09:25:07');

-- ============================================================
-- 2.2 CONFERENCE PROVINCES
-- Which provinces each conference covers
-- ============================================================

INSERT INTO `conference_provinces` (`id`, `conference_id`, `province`) VALUES
(1, 1, 'KwaZulu-Natal'),
(2, 2, 'Gauteng'),
(3, 2, 'North West'),
(4, 3, 'Free State'),
(5, 4, 'Limpopo'),
(6, 4, 'North West'),
(7, 4, 'Gauteng'),
(8, 5, 'Gauteng'),
(9, 5, 'Mpumalanga');

-- ============================================================
-- 2.3 AREAS (45 areas across all conferences)
-- ============================================================

-- Natal Conference (conference_id = 1) - 4 areas
INSERT INTO `areas` (`area_id`, `district_id`, `conference_id`, `area_name`, `area_president_name`, `area_director_name`, `created_at`) VALUES
(1,  19, 1, 'Doroth D',        NULL, NULL, '2026-08-12 09:25:07'),
(2,  19, 1, 'Ih Bonner',        NULL, NULL, '2026-08-12 09:25:07'),
(3,  19, 1, 'Ingrid Mpantsha',  NULL, NULL, '2026-08-12 09:25:07'),
(4,  19, 1, 'Victoria',         NULL, NULL, '2026-08-12 09:25:07');

-- West Conference (conference_id = 2) - 10 areas
INSERT INTO `areas` (`area_id`, `district_id`, `conference_id`, `area_name`, `area_president_name`, `area_director_name`, `created_at`) VALUES
(5,  19, 2, '1',  NULL, NULL, '2026-08-12 09:25:07'),
(6,  19, 2, '2',  NULL, NULL, '2026-08-12 09:25:07'),
(7,  19, 2, '3',  NULL, NULL, '2026-08-12 09:25:07'),
(8,  19, 2, '4',  NULL, NULL, '2026-08-12 09:25:07'),
(9,  19, 2, '5',  NULL, NULL, '2026-08-12 09:25:07'),
(10, 19, 2, '6',  NULL, NULL, '2026-08-12 09:25:07'),
(11, 19, 2, '7',  NULL, NULL, '2026-08-12 09:25:07'),
(12, 19, 2, '9',  NULL, NULL, '2026-08-12 09:25:07'),
(13, 19, 2, '10', NULL, NULL, '2026-08-12 09:25:07'),
(14, 19, 2, '11', NULL, NULL, '2026-08-12 09:25:07');

-- Orangia Conference (conference_id = 3) - 8 areas
INSERT INTO `areas` (`area_id`, `district_id`, `conference_id`, `area_name`, `area_president_name`, `area_director_name`, `created_at`) VALUES
(15, 19, 3, '1',  NULL, NULL, '2026-08-12 09:25:07'),
(16, 19, 3, '2',  NULL, NULL, '2026-08-12 09:25:07'),
(17, 19, 3, '3',  NULL, NULL, '2026-08-12 09:25:07'),
(18, 19, 3, '4',  NULL, NULL, '2026-08-12 09:25:07'),
(19, 19, 3, '6',  NULL, NULL, '2026-08-12 09:25:07'),
(20, 19, 3, '8',  NULL, NULL, '2026-08-12 09:25:07'),
(21, 19, 3, '9',  NULL, NULL, '2026-08-12 09:25:07'),
(46, 19, 3, '5',  NULL, NULL, '2026-08-12 09:25:07');

-- Mokone Memorial Conference (conference_id = 4) - 13 areas
INSERT INTO `areas` (`area_id`, `district_id`, `conference_id`, `area_name`, `area_president_name`, `area_director_name`, `created_at`) VALUES
(22, 19, 4, '1',  NULL, NULL, '2026-08-12 09:25:07'),
(23, 19, 4, '2',  NULL, NULL, '2026-08-12 09:25:07'),
(24, 19, 4, '3',  NULL, NULL, '2026-08-12 09:25:07'),
(25, 19, 4, '4',  NULL, NULL, '2026-08-12 09:25:07'),
(26, 19, 4, '5',  NULL, NULL, '2026-08-12 09:25:07'),
(27, 19, 4, '6',  NULL, NULL, '2026-08-12 09:25:07'),
(28, 19, 4, '7',  NULL, NULL, '2026-08-12 09:25:07'),
(29, 19, 4, '8',  NULL, NULL, '2026-08-12 09:25:07'),
(30, 19, 4, '9',  NULL, NULL, '2026-08-12 09:25:07'),
(31, 19, 4, '10', NULL, NULL, '2026-08-12 09:25:07'),
(32, 19, 4, '11', NULL, NULL, '2026-08-12 09:25:07'),
(33, 19, 4, '12', NULL, NULL, '2026-08-12 09:25:07'),
(34, 19, 4, '13', NULL, NULL, '2026-08-12 09:25:07');

-- East Conference (conference_id = 5) - 11 areas
INSERT INTO `areas` (`area_id`, `district_id`, `conference_id`, `area_name`, `area_president_name`, `area_director_name`, `created_at`) VALUES
(35, 19, 5, '1',  NULL, NULL, '2026-08-12 09:25:07'),
(36, 19, 5, '2',  NULL, NULL, '2026-08-12 09:25:07'),
(37, 19, 5, '3',  NULL, NULL, '2026-08-12 09:25:07'),
(38, 19, 5, '4',  NULL, NULL, '2026-08-12 09:25:07'),
(39, 19, 5, '5',  NULL, NULL, '2026-08-12 09:25:07'),
(40, 19, 5, '6',  NULL, NULL, '2026-08-12 09:25:07'),
(41, 19, 5, '7',  NULL, NULL, '2026-08-12 09:25:07'),
(42, 19, 5, '8',  NULL, NULL, '2026-08-12 09:25:07'),
(43, 19, 5, '9',  NULL, NULL, '2026-08-12 09:25:07'),
(44, 19, 5, '10', NULL, NULL, '2026-08-12 09:25:07'),
(45, 19, 5, '11', NULL, NULL, '2026-08-12 09:25:07');

-- ============================================================
-- 2.4 CHURCHES (190 churches - duplicates removed)
-- ============================================================

-- ----- Natal Conference (conference_id = 1) — 14 churches -----

INSERT INTO `churches` (`church_id`, `district_id`, `conference_id`, `area_id`, `local_church_name`, `local_church_president_name`, `local_church_director_name`, `status`, `created_at`) VALUES
(1,  19, 1, 4, 'Bethel',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(2,  19, 1, 2, 'David Temple AME',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(3,  19, 1, 4, 'Ebeneza Temple',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(4,  19, 1, 4, 'Hw Henning',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(5,  19, 1, 4, 'J.L Davis Hollycross',    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(6,  19, 1, 4, 'J.l Davis Magwa',         NULL, NULL, 'active', '2026-08-12 09:25:07'),
(7,  19, 1, 3, 'Jericho Crcuit',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(8,  19, 1, 2, 'Joel Memorial AME',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(9,  19, 1, 2, 'Jones Temple AME',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(10, 19, 1, 3, 'Mt. Zion',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(11, 19, 1, 2, 'Philimons Temple AME',    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(12, 19, 1, 2, 'Richard Allen AME',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(13, 19, 1, 3, 'St. Matthews',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(14, 19, 1, 3, 'Trinity',                 NULL, NULL, 'active', '2026-08-12 09:25:07');

-- ----- West Conference (conference_id = 2) — 32 churches -----

INSERT INTO `churches` (`church_id`, `district_id`, `conference_id`, `area_id`, `local_church_name`, `local_church_president_name`, `local_church_director_name`, `status`, `created_at`) VALUES
(16, 19, 2, 5,  'A.M Senatle',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(17, 19, 2, 9,  'AK Senatle',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(18, 19, 2, 11, 'Allen Temple',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(19, 19, 2, 7,  'Baberming Temple',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(20, 19, 2, 14, 'Bethel Chapel',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(21, 19, 2, 5,  'Bethel DK',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(22, 19, 2, 10, 'Bethel Mogale City',     NULL, NULL, 'active', '2026-08-12 09:25:07'),
(23, 19, 2, 10, 'Ebenezer',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(24, 19, 2, 14, 'Ebenezer Chapel',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(25, 19, 2, 9,  'Edith Bryant',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(26, 19, 2, 8,  'Emmanuel',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(27, 19, 2, 5,  'F.H Gow',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(28, 19, 2, 8,  'HJ BRYANT',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(29, 19, 2, 8,  'KS MALINGA',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(30, 19, 2, 13, 'Letsapa memorial',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(31, 19, 2, 8,  'MT ARARAT',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(32, 19, 2, 13, 'MTG Seate',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(33, 19, 2, 7,  'Makhene memorial',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(34, 19, 2, 12, 'Mareka Memorial',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(35, 19, 2, 14, 'Montshioa Chapel',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(36, 19, 2, 13, 'Moshoette memorial',     NULL, NULL, 'active', '2026-08-12 09:25:07'),
(37, 19, 2, 13, 'Mount Sinai',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(38, 19, 2, 10, 'Mt.Zion',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(39, 19, 2, 5,  'R.R Wright Chapel',      NULL, NULL, 'active', '2026-08-12 09:25:07'),
(40, 19, 2, 11, 'Robinson Chapel',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(41, 19, 2, 8,  'SP MAAROHANYE',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(42, 19, 2, 8,  'ST FRANCIS',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(43, 19, 2, 7,  'Sebedia chapel',         NULL, NULL, 'active', '2026-08-12 09:25:07'),
(44, 19, 2, 7,  'Second Bethel',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(45, 19, 2, 11, 'St Paul',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(46, 19, 2, 5,  'Thelma Mentor Chapel',   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(47, 19, 2, 9,  'Tilo Memorial',          NULL, NULL, 'active', '2026-08-12 09:25:07');

-- ----- Orangia Conference (conference_id = 3) — 28 churches -----

INSERT INTO `churches` (`church_id`, `district_id`, `conference_id`, `area_id`, `local_church_name`, `local_church_president_name`, `local_church_director_name`, `status`, `created_at`) VALUES
(48, 19, 3, 15, 'AG MOKAU',                           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(49, 19, 3, 16, 'BETHEL MEMORIAL',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(52, 19, 3, 20, 'Bethel Wesselsbron',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(53, 19, 3, 21, 'Bethel, Frankfort',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(54, 19, 3, 15, 'DG MING',                            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(55, 19, 3, 19, 'DG MING MAKHAMBULENG CHAPEL',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(56, 19, 3, 15, 'EBENEZER',                           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(57, 19, 3, 16, 'EMMANUEL BOTHAVILLE',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(58, 19, 3, 20, 'EMMANUEL BULTFONTEIN',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(59, 19, 3, 16, 'FC JAMES BLOEM',                     NULL, NULL, 'active', '2026-08-12 09:25:07'),
(60, 19, 3, 16, 'FLOYD FLAKE ALLEN TEMPLE',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(61, 19, 3, 18, 'J.L DAVIS DENEYSVILLE',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(62, 19, 3, 17, 'MABOTE VILJOENSKROON',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(63, 19, 3, 19, 'MT HOREB HARRISMITH',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(64, 19, 3, 15, 'MT HOREB WELKOM',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(65, 19, 3, 19, 'MT PISGAH BETHLEHEM',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(66, 19, 3, 16, 'MT ZION BLOEM',                      NULL, NULL, 'active', '2026-08-12 09:25:07'),
(67, 19, 3, 20, 'MT ZION HOOPSTAD',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(68, 19, 3, 18, 'MT ZION LINDLEY',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(69, 19, 3, 17, 'NEW GABASHANE VREDEFORT',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(70, 19, 3, 20, 'NJ LEMPE',                           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(71, 19, 3, 19, 'SABATA MACHESA CHAPEL MAKONG',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(72, 19, 3, 17, 'ST LEONARD PARYS',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(73, 19, 3, 19, 'ST PAUL CHAPEL NAMAHADI',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(74, 19, 3, 18, 'TRINITY SASOLBURG',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(75, 19, 3, 21, 'Tabernacle, Reitz',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(76, 19, 3, 18, 'XABA CHAPEL HEILBRON',               NULL, NULL, 'active', '2026-08-12 09:25:07');

-- ----- Mokone Memorial Conference (conference_id = 4) — 59 churches -----

INSERT INTO `churches` (`church_id`, `district_id`, `conference_id`, `area_id`, `local_church_name`, `local_church_president_name`, `local_church_director_name`, `status`, `created_at`) VALUES
(77,  19, 4, 34, 'Aganang',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(78,  19, 4, 25, 'Agnes B Hilderbrand',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(79,  19, 4, 32, 'Anna Senatle',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(80,  19, 4, 23, 'Antioch Solomondale',       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(81,  19, 4, 30, 'BETHEL AME CHURCH',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(82,  19, 4, 27, 'Bethel',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(83,  19, 4, 22, 'Charls Rathogwa Memorial',  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(84,  19, 4, 33, 'Chirwa Memorial',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(86,  19, 4, 25, 'DG Ming Chapel',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(87,  19, 4, 27, 'DM Robinson',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(88,  19, 4, 22, 'E.M. Makhuvha',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(89,  19, 4, 27, 'Ebenezer',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(90,  19, 4, 29, 'Edith Ming',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(91,  19, 4, 26, 'Emmanuel Temple',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(92,  19, 4, 24, 'FC Cummings',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(93,  19, 4, 24, 'FC James Chapel',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(94,  19, 4, 31, 'Fh Gouw',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(95,  19, 4, 25, 'GINYA MEMORIAL',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(96,  19, 4, 22, 'H..B. Senatle',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(97,  19, 4, 34, 'H.J Brayant',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(99,  19, 4, 23, 'HE Malaka Memorial',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(100, 19, 4, 24, 'Hickamn Chapel',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(101, 19, 4, 25, 'John E. Hunter Memorial',   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(102, 19, 4, 23, 'John E. Hunter-Seshego',    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(103, 19, 4, 32, 'KwaMhlanga',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(104, 19, 4, 31, 'Lake Bethesda',             'Leano Dikgomo', 'Boitumelo Mpharing', 'active', '2026-08-12 09:25:07'),
(105, 19, 4, 28, 'Lebala temple',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(106, 19, 4, 30, 'MOUNT HOREB AMEC',         NULL, NULL, 'active', '2026-08-12 09:25:07'),
(107, 19, 4, 28, 'Mable D. Ming',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(108, 19, 4, 33, 'Madiga Memorial',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(109, 19, 4, 22, 'Mara Curcuit',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(110, 19, 4, 28, 'Mathibe memorial',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(111, 19, 4, 33, 'Mogwase AME',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(112, 19, 4, 31, 'Mokone Temple',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(113, 19, 4, 33, 'Monnakato',                 NULL, NULL, 'active', '2026-08-12 09:25:07'),
(114, 19, 4, 27, 'Mount Olivet',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(115, 19, 4, 31, 'Mount Zion',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(116, 19, 4, 32, 'Mt Sinai',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(117, 19, 4, 32, 'Nellmapius',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(118, 19, 4, 29, 'New Bethel',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(119, 19, 4, 26, 'Nkosi Memorial',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(120, 19, 4, 26, 'Ntwane memorial',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(121, 19, 4, 29, 'Polokwane Circuit',         NULL, NULL, 'active', '2026-08-12 09:25:07'),
(122, 19, 4, 34, 'R.C Kgopong',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(123, 19, 4, 30, 'RICHARD MPONYA AME',        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(124, 19, 4, 29, 'SPS Chesane',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(125, 19, 4, 25, 'SS Manyane',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(126, 19, 4, 22, 'Sibasa Circuit',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(127, 19, 4, 22, 'Songozwi Curcuit',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(128, 19, 4, 23, 'T.R Kgarose',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(129, 19, 4, 33, 'Thabazimbi AME',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(130, 19, 4, 32, 'The Ark',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(131, 19, 4, 32, 'The Diamond',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(132, 19, 4, 24, 'Thomas Morumodi',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(133, 19, 4, 29, 'Thorometjane',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(134, 19, 4, 31, 'WN Nduna',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(135, 19, 4, 28, 'William White',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(137, 19, 4, 28, 'jerusalema E Ncha',         NULL, NULL, 'active', '2026-08-12 09:25:07');

-- ----- East Conference (conference_id = 5) — 57 churches -----

INSERT INTO `churches` (`church_id`, `district_id`, `conference_id`, `area_id`, `local_church_name`, `local_church_president_name`, `local_church_director_name`, `status`, `created_at`) VALUES
(138, 19, 5, 41, 'Amission Mokoena Memorial',     NULL, NULL, 'active', '2026-08-12 09:25:07'),
(139, 19, 5, 41, 'Bethel',                       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(140, 19, 5, 36, 'Bryant Memorial',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(141, 19, 5, 44, 'C.D Nthoba',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(142, 19, 5, 37, 'C.G Henning Snr Temple.',      NULL, NULL, 'active', '2026-08-12 09:25:07'),
(143, 19, 5, 45, 'C.L Opperman',                 NULL, NULL, 'active', '2026-08-12 09:25:07'),
(144, 19, 5, 43, 'Calvary Chapel',               NULL, NULL, 'active', '2026-08-12 09:25:07'),
(145, 19, 5, 38, 'Charlotte Maxeke',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(146, 19, 5, 43, 'Coan Chapel',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(147, 19, 5, 44, 'D Hunter',                     NULL, NULL, 'active', '2026-08-12 09:25:07'),
(148, 19, 5, 36, 'D.M Robinson',                 NULL, NULL, 'active', '2026-08-12 09:25:07'),
(149, 19, 5, 44, 'DM Robinson',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(150, 19, 5, 42, 'DWAI DWAI MEMORIAL',           NULL, NULL, 'active', '2026-08-12 09:25:07'),
(151, 19, 5, 39, 'Diepsloot AME',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(152, 19, 5, 38, 'E.M Gordon',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(153, 19, 5, 43, 'Emmanuel Chapel',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(154, 19, 5, 37, 'Emmanuel Temple',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(155, 19, 5, 42, 'Emmanuel Temple AMEC',         NULL, NULL, 'active', '2026-08-12 09:25:07'),
(156, 19, 5, 40, 'FM GOW MEMORIAL',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(157, 19, 5, 45, 'FM Gow',                       NULL, NULL, 'active', '2026-08-12 09:25:07'),
(158, 19, 5, 39, 'First AME',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(159, 19, 5, 37, 'GD Robinson',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(160, 19, 5, 40, 'Grace AME Church',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(161, 19, 5, 36, 'H.B Senatle',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(163, 19, 5, 38, 'I.H Bonner',                   NULL, NULL, 'active', '2026-08-12 09:25:07'),
(164, 19, 5, 45, 'JP Mthombeni',                 NULL, NULL, 'active', '2026-08-12 09:25:07'),
(165, 19, 5, 42, 'Jappie Tantsi Memorial AMEC',  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(166, 19, 5, 37, 'Jordan Temple',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(169, 19, 5, 45, 'Kabokweni',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),

(171, 19, 5, 35, 'L.W Ntloko Memorial',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(172, 19, 5, 38, 'M.M Mokone Memorial',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(174, 19, 5, 45, 'MS Khoza',                     NULL, NULL, 'active', '2026-08-12 09:25:07'),
(175, 19, 5, 45, 'Masibambisane',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(176, 19, 5, 39, 'Mokone Memorial',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(177, 19, 5, 43, 'Nazareth Chapel',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(178, 19, 5, 35, 'O.L Sherman',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(181, 19, 5, 41, 'Perseverance Duduza',          NULL, NULL, 'active', '2026-08-12 09:25:07'),
(182, 19, 5, 41, 'Perseverance Tsakane',         NULL, NULL, 'active', '2026-08-12 09:25:07'),
(183, 19, 5, 40, 'R.R Wright Temple',            NULL, NULL, 'active', '2026-08-12 09:25:07'),
(184, 19, 5, 42, 'RS Thelela AMEC',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(185, 19, 5, 37, 'Robinson Temple',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(186, 19, 5, 38, 'Second Bethel',                NULL, NULL, 'active', '2026-08-12 09:25:07'),
(187, 19, 5, 44, 'Senatle-Ming, Rust-ter-Vaal',  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(188, 19, 5, 39, 'Sims Tabernacle',              NULL, NULL, 'active', '2026-08-12 09:25:07'),
(189, 19, 5, 40, 'Sir Thomas A.M.E',             NULL, NULL, 'active', '2026-08-12 09:25:07'),
(190, 19, 5, 35, 'St. Peter',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(191, 19, 5, 35, 'Theo Mareka',                  NULL, NULL, 'active', '2026-08-12 09:25:07'),
(192, 19, 5, 36, 'Trinity',                      NULL, NULL, 'active', '2026-08-12 09:25:07'),
(193, 19, 5, 39, 'WM Ndlazi',                    NULL, NULL, 'active', '2026-08-12 09:25:07'),
(194, 19, 5, 36, 'Wedel',                        NULL, NULL, 'active', '2026-08-12 09:25:07'),
(196, 19, 5, 43, 'Z.S Mthembu Tabernacle',       NULL, NULL, 'active', '2026-08-12 09:25:07');

-- ============================================================
-- END OF SCRIPT
--
-- Summary:
--   5 Conferences
--   9 Conference-Province mappings
--   45 Areas
--   182 Churches (14 duplicates removed, 3 typos fixed)
--
-- Data sources:
--   - conferences.sql (production dump, leadership enriched)
--   - areas.sql (production dump)
--   - churches.sql (production dump, duplicates removed)
--   - mock_data.sql (conference leadership & province data)
-- ============================================================
