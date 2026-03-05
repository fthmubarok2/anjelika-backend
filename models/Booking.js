const db = require('../config/db');

const Booking = {
  create: (data, callback) => {
    const query = `INSERT INTO bookings 
      (ibu_id, tanggal_booking, lokasi_jemput, keterangan) 
      VALUES (?, ?, ?, ?)`;
    const values = [
      data.ibu_id, data.tanggal_booking, data.lokasi_jemput, data.keterangan || null
    ];
    db.query(query, values, callback);
  },

  findById: (id, callback) => {
    db.query('SELECT * FROM bookings WHERE id = ?', [id], callback);
  },

  updateStatus: (id, status, callback) => {
    db.query('UPDATE bookings SET status = ? WHERE id = ?', [status, id], callback);
  }
};

module.exports = Booking;
