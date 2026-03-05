const User = require('../models/User');
const db = require('../config/db');

const hashPassword = User.hashPassword;

// Buat user baru dengan role driver
const createUser = async (nama, email, hashedPassword) => {
  try {
    const result = await User.create({ nama, email, password: hashedPassword, role: 'driver' });
    return result;
  } catch (err) {
    throw err;
  }
};

// Simpan data driver
const createDriver = (userId, alamat, no_hp) => {
  return new Promise((resolve, reject) => {
    const query = 'INSERT INTO driver (user_id, alamat, no_hp) VALUES (?, ?, ?)';
    db.query(query, [userId, alamat, no_hp], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Ambil detail driver berdasarkan user_id (untuk profile)
const getDetailByUserId = (userId) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT u.nama, d.alamat, d.no_hp
      FROM driver d
      JOIN users u ON u.id = d.user_id
      WHERE d.user_id = ?
    `;
    db.query(query, [userId], (err, result) => {
      if (err) return reject(err);
      if (result.length === 0) return reject(new Error('Driver details not found'));
      resolve(result[0]);
    });
  });
};

// Ambil detail driver berdasarkan driver.id (untuk admin)
const getDetailById = (driverId) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT u.nama, d.alamat, d.no_hp
      FROM driver d
      JOIN users u ON u.id = d.user_id
      WHERE d.id = ?
    `;
    db.query(query, [driverId], (err, result) => {
      if (err) return reject(err);
      if (result.length === 0) return reject(new Error('Driver tidak ditemukan'));
      resolve(result[0]);
    });
  });
};

// Update data driver berdasarkan userId
const updateDriverByUserId = (userId, alamat, no_hp) => {
  return new Promise((resolve, reject) => {
    const query = 'UPDATE driver SET alamat = ?, no_hp = ? WHERE user_id = ?';
    db.query(query, [alamat, no_hp, userId], (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

// Update data user terkait driver
const updateUserById = async (userId, nama, email) => {
  try {
    await User.updateUserById(userId, nama, email);
  } catch (err) {
    throw err;
  }
};

module.exports = {
  hashPassword,
  createUser,
  createDriver,
  getDetailByUserId,
  getDetailById,
  updateDriverByUserId,
  updateUserById
};
