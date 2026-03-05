SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- =====================
-- DATABASE
-- =====================
CREATE DATABASE IF NOT EXISTS anjelika_db;
USE anjelika_db;

-- =====================
-- TABLE users
-- =====================
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','ibu','driver') NOT NULL,
  status ENUM('pending','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO users (id, nama, email, password, role, status, created_at) VALUES
(6, 'Admin Utama', 'admin@anjelika.com', '$2a$12$lpTVX5hJBn69/OnbrwiMjO2sI7Stns0M5YitUSxcquF0/sND1f2Ki', 'admin', 'approved', '2025-05-17 16:50:16'),
(13, 'Ibu A', 'tesibu@example.com', '$2b$10$zXIe63xY1WoSzG0Wp7GzquBhCVjQRZdNL552uLAlMn7ZBHWDyYC9G', 'ibu', 'approved', '2025-05-18 13:43:18'),
(21, 'Driver Test', 'driver.test@example.com', '$2b$10$p5Lreq1/2q2DZZjqOYBXTuow1lnp6Nx.JR4MO2xHIhIsFI4GqC4Gu', 'driver', 'pending', '2025-05-21 07:27:38'),
(22, 'Ibu A', 'ibu@example.com', '$2b$10$Dusx6ZVtnNEF1d9Y57AWIOxNd/kdgi.ej7KoiCnupImnBi9iUKiBe', 'ibu', 'pending', '2025-05-21 16:07:55'),
(23, 'Driver tes', 'driver@example.com', '$2b$10$SjvF3ONOtHZgQMaCNzZeZOM7ZRXFleX.VXglrACRIdzZ54jhHQf4S', 'driver', 'approved', '2025-05-21 16:19:42'),
(24, 'Driver Admin', 'driveradmin@example.com', '$2b$10$KLlWv/5Y9U4JlD3xuXL8neY.Ky84sLPy4Qfxv55lYbIN7.urd98ju', 'driver', 'pending', '2025-05-21 16:23:18');

-- =====================
-- TABLE ibu
-- =====================
CREATE TABLE ibu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  nik VARCHAR(20) NOT NULL,
  alamat TEXT NOT NULL,
  no_hp VARCHAR(20),
  usia_kandungan_minggu INT,
  usia_kandungan_hari INT,
  tanggal_input_kandungan DATE DEFAULT CURRENT_DATE
) ENGINE=InnoDB;

INSERT INTO ibu (id, user_id, nik, alamat, no_hp, usia_kandungan_minggu, usia_kandungan_hari, tanggal_input_kandungan) VALUES
(4, 13, '1234567890', 'Jl. Raya No. 1', '081234567890', 1, 2, '2025-05-18'),
(7, 22, '12345671890', 'Jl. Mawar No.1', '08123456789', 0, 6, '2025-05-21');

-- =====================
-- TABLE driver
-- =====================
CREATE TABLE driver (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  alamat TEXT,
  no_hp VARCHAR(20)
) ENGINE=InnoDB;

INSERT INTO driver (id, user_id, alamat, no_hp) VALUES
(5, 21, 'Jl. Melati No.2', '08987654321'),
(6, 23, 'Jl. Pahlawan No.3', '08123456781');

-- =====================
-- TABLE direct (VERSI TERBARU)
-- =====================
CREATE TABLE direct (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ibu_id INT NOT NULL,
  driver_id INT DEFAULT NULL,
  lokasi_jemput VARCHAR(255) NOT NULL,
  status ENUM('pending','accepted','in-progress','completed','rejected','cancelled','not-available') DEFAULT 'pending',
  cancelled_by ENUM('ibu','driver','admin','system'),
  alasan TEXT,
  verification_status ENUM('pending','verified','rejected') DEFAULT 'pending',
  verification_note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================
-- TABLE sessions
-- =====================
CREATE TABLE sessions (
  session_id VARCHAR(128) NOT NULL PRIMARY KEY,
  expires INT UNSIGNED NOT NULL,
  data MEDIUMTEXT
) ENGINE=InnoDB;

COMMIT;
