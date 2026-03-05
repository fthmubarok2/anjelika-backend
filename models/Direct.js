const db = require('../config/db');

// === Buat permintaan direct baru ===
const createDirect = (ibuId, lokasiJemput, callback) => {
  const query = `
    INSERT INTO direct (ibu_id, lokasi_jemput, status, verification_status)
    VALUES (?, ?, 'pending', 'pending')
  `;
  db.query(query, [ibuId, lokasiJemput], callback);
};

const getAllDirects = (callback) => {
  const query = `
    SELECT 
      d.id AS direct_id,
      d.status,
      d.verification_status,
      d.lokasi_jemput,
      d.cancelled_by,
      d.created_at,
      i.user_id AS ibu_user_id,
      u.nama AS ibu_nama,
      i.no_hp AS ibu_no_hp,
      i.usia_kandungan_minggu,
      i.usia_kandungan_hari,
      dr.user_id AS driver_user_id,
      du.nama AS driver_nama,
      dr.no_hp AS driver_no_hp
    FROM direct d
    LEFT JOIN ibu i ON d.ibu_id = i.id
    LEFT JOIN users u ON i.user_id = u.id
    LEFT JOIN driver dr ON d.driver_id = dr.user_id
    LEFT JOIN users du ON dr.user_id = du.id
    ORDER BY d.created_at DESC
  `;
  db.query(query, callback);
};


// === Ambil direct berdasarkan ID ===
const getDirectById = (id, callback) => {
  const query = `SELECT * FROM direct WHERE id = ?`;
  db.query(query, [id], (err, results) => {
    if (err) return callback(err);
    callback(null, results[0] || null);
  });
};

// === Update status direct (oleh driver) ===
const updateDirectStatus = (id, status, callback) => {
  const query = `UPDATE direct SET status = ? WHERE id = ?`;
  db.query(query, [status, id], callback);
};

// === Update verifikasi direct (oleh admin) ===
const updateVerificationStatus = (id, verification_status, verification_note, callback) => {
  const query = `
    UPDATE direct
    SET verification_status = ?, verification_note = ?
    WHERE id = ?
  `;
  db.query(query, [verification_status, verification_note, id], callback);
};

// === Driver menerima direct ===
const acceptDirect = (id, driverId, callback) => {
  const query = `
    UPDATE direct 
    SET driver_id = ?, status = 'accepted'
    WHERE id = ? AND status = 'pending' AND driver_id IS NULL
  `;
  db.query(query, [driverId, id], callback);
};

// === Driver menolak direct ===
const rejectDirect = (id, callback) => {
  const query = `UPDATE direct SET status = 'rejected' WHERE id = ?`;
  db.query(query, [id], callback);
};

// === Batalkan direct (oleh ibu/driver/admin) ===
const cancelDirect = (id, cancelledBy, alasan = null, callback) => {
  const query = `
    UPDATE direct
    SET status = 'cancelled', cancelled_by = ?, alasan = ?
    WHERE id = ?
  `;
  db.query(query, [cancelledBy, alasan, id], callback);
};

// === Auto-cancel jika driver tidak tersedia ===
const autoCancelDirect = (id, callback) => {
  const query = `
    UPDATE direct
    SET status = 'not-available', alasan = 'Driver tidak tersedia'
    WHERE id = ? AND status = 'pending'
  `;
  db.query(query, [id], callback);
};

// === Ambil riwayat direct berdasarkan ibu_id ===
const getDirectsByIbu = (ibuId, callback) => {
  const query = `
    SELECT * FROM direct 
    WHERE ibu_id = ? 
    ORDER BY created_at DESC
  `;
  db.query(query, [ibuId], callback);
};

// === Ambil status direct berdasarkan ID ===
const getStatusById = (id, callback) => {
  const query = 'SELECT status FROM direct WHERE id = ?';
  db.query(query, [id], (err, results) => {
    if (err) return callback(err);
    if (results.length === 0) return callback(new Error('Direct tidak ditemukan'));
    callback(null, results[0].status);
  });
};

// === Ambil direct pending untuk auto-cancel cron ===
const getPendingDirects = (callback) => {
  const query = `
    SELECT id, created_at
    FROM direct
    WHERE status = 'pending'
  `;
  db.query(query, callback);
};

// === Ambil direct aktif (belum selesai / belum diverifikasi admin) untuk ibu ===
const getActiveDirectByIbu = (ibuId, callback) => {
  const query = `
    SELECT * FROM direct
    WHERE ibu_id = ?
      AND (
        status IN ('pending', 'accepted', 'in-progress') 
        OR (status='completed' AND verification_status!='verified')
      )
    ORDER BY created_at DESC
    LIMIT 1
  `;
  db.query(query, [ibuId], (err, results) => {
    if (err) return callback(err);
    callback(null, results[0] || null);
  });
};

// === Helper: cek apakah driver sibuk ===
const isDriverBusy = (driverId, callback) => {
  getAllDirects((err, directs) => {
    if (err) return callback(err);
    const busy = directs.some(d =>
      d.driver_id === driverId &&
      (
        ['accepted', 'in-progress'].includes(d.status) ||
        (d.status === 'completed' && d.verification_status !== 'verified')
      )
    );
    callback(null, busy);
  });
};

module.exports = {
  createDirect,
  getAllDirects,
  getDirectById,
  updateDirectStatus,
  updateVerificationStatus,
  acceptDirect,
  rejectDirect,
  cancelDirect,
  autoCancelDirect,
  getDirectsByIbu,
  getStatusById,
  getPendingDirects,
  getActiveDirectByIbu,
  isDriverBusy
};
