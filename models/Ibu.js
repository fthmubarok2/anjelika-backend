const db = require('../config/db');
const User = require('../models/User');  
const bcrypt = require('bcryptjs');

const checkNik = (nik) => {
  return new Promise((resolve, reject) => {
    db.query('SELECT * FROM ibu WHERE nik = ?', [nik], (err, result) => {
      if (err) reject(err);
      resolve(result.length > 0);
    });
  });
};

const createUser = (nama, email, hashedPassword) => {
  return User.create({ nama, email, password: hashedPassword, role: 'ibu' });
};

const createIbu = (userId, nik, alamat, no_hp, usia_kandungan_minggu, usia_kandungan_hari) => {
  return new Promise((resolve, reject) => {
    db.query(
      'INSERT INTO ibu (user_id, nik, alamat, no_hp, usia_kandungan_minggu, usia_kandungan_hari, tanggal_input_kandungan) VALUES (?, ?, ?, ?, ?, ?, CURDATE())', 
      [userId, nik, alamat, no_hp, usia_kandungan_minggu, usia_kandungan_hari], 
      (err, result) => {
        if (err) reject(err);
        resolve(result);
      }
    );
  });
};

const getDetailByUserId = (userId) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT u.nama, i.no_hp, i.alamat, i.usia_kandungan_minggu, i.usia_kandungan_hari
      FROM ibu i
      JOIN users u ON u.id = i.user_id
      WHERE i.user_id = ?
    `;
    db.query(query, [userId], (err, result) => {
      if (err) return reject(err);
      if (result.length === 0) return reject(new Error('Ibu details not found'));
      resolve(result[0]);
    });
  });
};


const updateIbuByUserId = (userId, alamat, no_hp) => {
  return new Promise((resolve, reject) => {
    db.query('UPDATE ibu SET alamat = ?, no_hp = ? WHERE user_id = ?', [alamat, no_hp, userId], (err, result) => {
      if (err) reject(err);
      resolve(result);
    });
  });
};

// Fungsi baru: ambil ID ibu dari user_id
const getIdByUserId = (userId) => {
  return new Promise((resolve, reject) => {
    const query = 'SELECT id FROM ibu WHERE user_id = ?';
    db.query(query, [userId], (err, results) => {
      if (err) return reject(err);
      if (!results || results.length === 0) return reject(new Error('Ibu tidak ditemukan'));
      resolve(results[0].id);
    });
  });
};


// Ambil semua data ibu
const getAllIbu = () => {
  return new Promise((resolve, reject) => {
    const query = 'SELECT * FROM ibu';
    db.query(query, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
};


module.exports = {
  checkNik,
  createUser,
  createIbu,
  getDetailByUserId,
  updateIbuByUserId,
  getIdByUserId,
  getAllIbu,
};
