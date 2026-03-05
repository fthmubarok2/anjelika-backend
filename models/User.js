const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Buat user baru
const create = async (data) => {
  const query = 'INSERT INTO users (nama, email, password, role, status) VALUES (?, ?, ?, ?, ?)';
  const values = [data.nama, data.email, data.password, data.role, data.status || 'pending'];
  return new Promise((resolve, reject) => {
    db.query(query, values, (err, result) => {
      if (err) return reject(err);
      resolve(result.insertId);
    });
  });
};

// Cari user berdasarkan email
const findByEmail = async (email) => {
  const query = 'SELECT * FROM users WHERE email = ?';
  return new Promise((resolve, reject) => {
    db.query(query, [email], (err, result) => {
      if (err) return reject(err);
      resolve(result[0] || null);
    });
  });
};

// Cari user berdasarkan ID
const findById = async (id) => {
  const query = 'SELECT id, nama, email, role, status FROM users WHERE id = ? LIMIT 1';
  return new Promise((resolve, reject) => {
    db.query(query, [id], (err, result) => {
      if (err) return reject(err);
      if (result.length === 0) return reject(new Error('Data yang Anda cari tidak ditemukan'));
      resolve(result[0]);
    });
  });
};

// Approve user
const approveUser = async (id) => {
  return new Promise((resolve, reject) => {
    db.query('UPDATE users SET status = "approved" WHERE id = ?', [id], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Reject user
const rejectUser = async (id) => {
  return new Promise((resolve, reject) => {
    db.query('UPDATE users SET status = "rejected" WHERE id = ?', [id], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Cari user berdasarkan role
const findByRole = async (role) => {
  if (role !== 'driver' && role !== 'ibu') throw new Error('Role tidak valid untuk admin');

  const query = `
    SELECT 
      u.id, u.nama, u.email, u.role, u.status,
      i.nik, i.alamat, i.no_hp, i.usia_kandungan_minggu, i.usia_kandungan_hari,
      d.alamat AS driver_alamat, d.no_hp AS driver_no_hp
    FROM users u
    LEFT JOIN ibu i ON u.id = i.user_id
    LEFT JOIN driver d ON u.id = d.user_id
    WHERE u.role = ?
  `;
  return new Promise((resolve, reject) => {
    db.query(query, [role], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Ambil semua user kecuali admin
const getAllUsers = async () => {
  const query = `
    SELECT 
      u.id, u.nama, u.email, u.role, u.status,
      i.nik, i.alamat, i.no_hp, i.usia_kandungan_minggu, i.usia_kandungan_hari,
      d.alamat AS driver_alamat, d.no_hp AS driver_no_hp
    FROM users u
    LEFT JOIN ibu i ON u.id = i.user_id
    LEFT JOIN driver d ON u.id = d.user_id
    WHERE u.role != "admin"
  `;
  return new Promise((resolve, reject) => {
    db.query(query, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Ambil user pending (driver & ibu)
const getPendingUsers = async () => {
  const query = `
    SELECT 
      u.id, u.nama, u.email, u.role, u.status,
      i.nik, i.alamat, i.no_hp, i.usia_kandungan_minggu, i.usia_kandungan_hari,
      d.alamat AS driver_alamat, d.no_hp AS driver_no_hp
    FROM users u
    LEFT JOIN ibu i ON u.id = i.user_id
    LEFT JOIN driver d ON u.id = d.user_id
    WHERE u.status = "pending" AND (u.role = "ibu" OR u.role = "driver")
  `;
  return new Promise((resolve, reject) => {
    db.query(query, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Hapus user berdasarkan id (kecuali admin)
const deleteUser = async (id) => {
  return new Promise((resolve, reject) => {
    db.query('DELETE FROM users WHERE id = ? AND role != "admin"', [id], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Hapus semua user (kecuali admin)
const deleteAllUsers = async () => {
  return new Promise((resolve, reject) => {
    db.query('DELETE FROM users WHERE role != "admin"', (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Verifikasi password
const verifyPassword = async (inputPassword, storedPassword) => {
  return bcrypt.compare(inputPassword, storedPassword);
};

// Update user (nama, email)
const updateUserById = async (userId, nama, email) => {
  const query = 'UPDATE users SET nama = ?, email = ? WHERE id = ?';
  return new Promise((resolve, reject) => {
    db.query(query, [nama, email, userId], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Hash password
const hashPassword = async (password) => {
  return bcrypt.hash(password, 10);
};

module.exports = {
  create,
  findByEmail,
  findById,
  approveUser,
  rejectUser,
  findByRole,
  getAllUsers,
  getPendingUsers,
  deleteUser,
  deleteAllUsers,
  verifyPassword,
  updateUserById,
  hashPassword
};
