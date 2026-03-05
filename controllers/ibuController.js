// controllers/ibuController.js
const ibuModel = require('../models/Ibu');
const User = require('../models/User');
const constants = require('../utils/constants');
const directModel = require('../models/Direct');
const driverModel = require('../models/Driver');

// === REGISTER IBU ===
const registerIbu = async (req, res) => {
  const { nama, email, password, nik, alamat, no_hp, usia_kandungan_minggu, usia_kandungan_hari } = req.body;
  if (!nama || !email || !password || !nik || !alamat || !no_hp || usia_kandungan_minggu === undefined || usia_kandungan_hari === undefined) {
    return res.status(400).json({ message: 'Semua field harus diisi.' });
  }

  try {
    if (await User.findByEmail(email)) return res.status(400).json({ message: 'Email sudah terdaftar' });
    if (await ibuModel.checkNik(nik)) return res.status(400).json({ message: 'NIK sudah terdaftar' });

    const hashedPassword = await User.hashPassword(password);
    const userId = await ibuModel.createUser(nama, email, hashedPassword);
    await ibuModel.createIbu(userId, nik, alamat, no_hp, usia_kandungan_minggu, usia_kandungan_hari);

    res.status(201).json({ message: 'Registrasi ibu berhasil, menunggu persetujuan admin' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal registrasi ibu', error: error.message || error });
  }
};

// === GET PROFILE IBU ===
const getProfileIbu = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    const ibuDetails = await ibuModel.getDetailByUserId(userId);
    res.json({ ...user, ...ibuDetails });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil profil ibu', error: error.message });
  }
};

// === UPDATE PROFILE IBU ===
const updateProfileIbu = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const { nama, email, alamat, no_hp } = req.body;

    await User.updateUserById(userId, nama, email);
    await ibuModel.updateIbuByUserId(userId, alamat, no_hp);

    res.json({ message: 'Profil ibu berhasil diperbarui' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui profil ibu', error: error.message });
  }
};

// === CREATE DIRECT ===
const createDirect = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const { lokasiJemput } = req.body;
    if (!lokasiJemput) return res.status(400).json({ message: 'Lokasi jemput harus diisi.' });

    const ibuId = await ibuModel.getIdByUserId(userId);

    // Cek apakah ada direct aktif yang belum selesai atau belum diverifikasi
    directModel.getActiveDirectByIbu(ibuId, (err, aktif) => {
      if (err) return res.status(500).json({ message: 'Gagal memeriksa direct aktif', error: err });

      if (aktif) {
        return res.status(400).json({
          message: `Anda masih memiliki permintaan dengan status '${aktif.status}' (verifikasi: '${aktif.verification_status}'). Tunggu hingga selesai dan diverifikasi admin.`,
        });
      }

      // Buat direct baru
      directModel.createDirect(ibuId, lokasiJemput, (err2, result) => {
        if (err2) return res.status(500).json({ message: 'Gagal membuat permintaan penjemputan', error: err2 });
        res.status(201).json({ message: 'Permintaan penjemputan berhasil dibuat', id: result.insertId });
      });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === GET DIRECT HISTORY ===
const getDirectHistory = async (req, res) => {
  try {
    const ibuId = await ibuModel.getIdByUserId(req.session.user.id);
    directModel.getDirectsByIbu(ibuId, (err, results) => {
      if (err) return res.status(500).json({ message: 'Gagal mengambil riwayat penjemputan', error: err });
      if (!results || results.length === 0) return res.status(404).json({ message: 'Belum ada riwayat penjemputan' });
      res.json({ message: 'Data riwayat ditemukan', data: results });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === CANCEL DIRECT ===
const cancelDirect = async (req, res) => {
  try {
    const directId = req.params.id;
    const { alasan } = req.body;
    if (!alasan) return res.status(400).json({ message: 'Alasan pembatalan harus diisi.' });

    const ibuId = await ibuModel.getIdByUserId(req.session.user.id);

    directModel.getDirectById(directId, (err, direct) => {
      if (err) return res.status(500).json({ message: 'Gagal mengambil data permintaan', error: err });
      if (!direct) return res.status(404).json({ message: 'Permintaan tidak ditemukan' });

      if (direct.ibu_id !== ibuId) return res.status(403).json({ message: 'Anda tidak berhak membatalkan permintaan ini' });

      const diffSeconds = (new Date() - new Date(direct.created_at)) / 1000;
      if (diffSeconds > constants.CANCELLATION_WINDOW_DIRECT) {
        return res.status(400).json({ message: 'Batas waktu pembatalan sudah terlewat' });
      }

      directModel.cancelDirect(directId, 'ibu', alasan, (err2) => {
        if (err2) return res.status(500).json({ message: 'Gagal membatalkan permintaan', error: err2 });
        res.json({ message: 'Permintaan penjemputan berhasil dibatalkan', alasan });
      });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === GET DETAIL DIRECT BY ID ===
const getDetailDirectById = async (req, res) => {
  try {
    const directId = req.params.id;
    const ibuId = await ibuModel.getIdByUserId(req.session.user.id);

    directModel.getDirectById(directId, async (err, direct) => {
      if (err) return res.status(500).json({ message: 'Gagal mengambil data penjemputan', error: err });
      if (!direct) return res.status(404).json({ message: 'Permintaan penjemputan tidak ditemukan' });
      if (direct.ibu_id !== ibuId) return res.status(403).json({ message: 'Anda tidak berhak melihat data ini' });

      const statusText = constants.statusMessages[direct.status] || direct.status;
      let driverInfo = null;

      if (direct.driver_id) {
        try {
          const driverResults = await driverModel.getDetailByUserId(direct.driver_id);
          if (driverResults) {
            driverInfo = { nama: driverResults.nama, no_hp: driverResults.no_hp };
          }
        } catch {
          driverInfo = null;
        }
      }

      res.json({
        id: direct.id,
        status: direct.status,
        status_text: statusText,
        lokasi_jemput: direct.lokasi_jemput,
        verification_status: direct.verification_status,
        cancelled_by: direct.cancelled_by,
        created_at: direct.created_at,
        driver: driverInfo,
      });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  registerIbu,
  getProfileIbu,
  updateProfileIbu,
  createDirect,
  getDirectHistory, 
  cancelDirect,
  getDetailDirectById,
};
