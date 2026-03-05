const directModel = require('../models/Direct');
const driverModel = require('../models/Driver');
const constants = require('./constants');
const db = require('../config/db'); 

// Fungsi untuk cek ketersediaan driver
const getAvailableDriverCount = async () => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT COUNT(*) AS count
      FROM driver d
      LEFT JOIN direct dir 
        ON d.user_id = dir.driver_id 
        AND dir.status IN ('accepted', 'in-progress')
      WHERE dir.id IS NULL
    `;
    db.query(query, (err, results) => { // pakai db.query, bukan directModel.db.query
      if (err) return reject(err);
      resolve(results[0].count);
    });
  });
};

// Fungsi auto-cancel directs jika driver tidak tersedia
const autoCancelPendingDirects = async () => {
  try {
    const directs = await new Promise((resolve, reject) => {
      directModel.getPendingDirects((err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });

    if (!directs || directs.length === 0) return;

    for (const direct of directs) {
      const availableDrivers = await getAvailableDriverCount();
      if (availableDrivers === 0) {
        // Batalkan direct otomatis
        directModel.cancelDirect(
          direct.id,
          'system',
          'Driver tidak tersedia',
          (err2) => {
            if (err2) console.error('Gagal membatalkan direct otomatis:', err2);
            else console.log(`Direct ID ${direct.id} dibatalkan otomatis karena driver tidak tersedia`);
          }
        );
      }
    }
  } catch (error) {
    console.error('Error auto-cancel directs:', error);
  }
};

module.exports = autoCancelPendingDirects;
