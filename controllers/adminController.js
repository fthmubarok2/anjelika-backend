const User = require('../models/User');
const ibuModel = require('../models/Ibu');
const driverModel = require('../models/Driver');
const directModel = require('../models/Direct');
const constants = require('../utils/constants');
const ibuController = require('./ibuController');
const driverController = require('./driverController');

// === REGISTER IBU & DRIVER ===
const registerIbuByAdmin = (req, res) => ibuController.registerIbu(req, res);
const registerDriverByAdmin = (req, res) => driverController.registerDriver(req, res);

// === APPROVE / REJECT USER ===
const approveUser = async (req, res) => {
  const { id } = req.params;
  try {
    await User.approveUser(id);
    res.json({ message: 'User berhasil disetujui' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menyetujui user', error: err });
  }
};

const rejectUser = async (req, res) => {
  const { id } = req.params;
  try {
    await User.rejectUser(id);
    res.json({ message: 'User berhasil ditolak' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menolak user', error: err });
  }
};

// === GET USERS ===
const getUsersByRole = async (req, res) => {
  const { role } = req.params;
  if (role !== 'ibu' && role !== 'driver') {
    return res.status(400).json({ message: 'Role tidak valid untuk admin' });
  }

  try {
    const users = await User.findByRole(role);
    const processed = users.map(u => constants.processUserByRole(u));
    res.json(processed);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mencari user berdasarkan role', error: err });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.getAllUsers();
    const filtered = users.filter(u => u.role === 'ibu' || u.role === 'driver');
    const processed = filtered.map(u => constants.processUserByRole(u));
    res.json(processed);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil semua user', error: err });
  }
};

const getPendingUsers = async (req, res) => {
  try {
    const users = await User.getPendingUsers();
    const filtered = users.filter(u => u.role === 'ibu' || u.role === 'driver');
    const processed = filtered.map(u => constants.processUserByRole(u));
    res.json(processed);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil user pending', error: err });
  }
};

// === GET / DELETE / UPDATE USER ===
const getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'Data user tidak ditemukan' });
    if (user.role === 'admin') return res.status(403).json({ message: 'Data admin tidak dapat diambil' });

    let details = null;
    if (user.role === 'ibu') details = await ibuModel.getDetailByUserId(id).catch(() => null);
    else if (user.role === 'driver') details = await driverModel.getDetailByUserId(id).catch(() => null);

    const finalUser = { ...user, ...details };
    res.json(constants.processUserByRole(finalUser));
  } catch (err) {
    res.status(500).json({ message: 'Data user tidak ditemukan', error: err });
  }
};

const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    await User.deleteUser(id);
    res.json({ message: 'User berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus user', error: err });
  }
};

const deleteAllUsers = async (req, res) => {
  try {
    await User.deleteAllUsers();
    res.json({ message: 'Semua user (kecuali admin) berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus user', error: err });
  }
};

const updateUserById = async (req, res) => {
  const { id } = req.params;
  const { nama, email } = req.body;
  try {
    await User.updateUserById(id, nama, email);
    res.json({ message: 'User berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui data user', error: err });
  }
};

// === DIRECTS ===
const getAllDirects = (req, res) => {
  directModel.getAllDirects((err, directs) => {
    if (err) {
      return res.status(500).json({
        message: 'Gagal mengambil data permintaan penjemputan',
        error: err
      });
    }

const result = directs.map(d => ({
  direct_id: d.direct_id,
  status: d.status,
  verification_status: d.verification_status,
  lokasi_jemput: d.lokasi_jemput,
  cancelled_by: d.cancelled_by,
  created_at: d.created_at,
  ibu: d.ibu_nama ? { 
    nama: d.ibu_nama, 
    no_hp: d.ibu_no_hp,
    usia_kandungan_minggu: d.usia_kandungan_minggu,
    usia_kandungan_hari: d.usia_kandungan_hari
  } : null,
  driver: d.driver_nama ? { 
    nama: d.driver_nama, 
    no_hp: d.driver_no_hp 
  } : null
}));


    res.json(result);
  });
};

// === DETAIL DIRECT ===
const getDetailDirectById = async (req, res) => {
  const { id } = req.params;
  try {
    const direct = await directModel.getDirectById(id);
    if (!direct) return res.status(404).json({ message: 'Direct tidak ditemukan' });

    res.json(direct);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil detail direct', error: err });
  }
};
// === VERIFIKASI ADMIN (FINAL) ===
const verifyCompletion = async (req, res) => {
  const { id } = req.params;
  const { verification_status, verification_note } = req.body;

  if (!['verified', 'rejected'].includes(verification_status)) {
    return res.status(400).json({
      message: "Status verifikasi tidak valid. Gunakan 'verified' atau 'rejected'."
    });
  }

  try {
    directModel.getDirectById(id, async (err, direct) => {
      if (err) return res.status(500).json({ message: 'Gagal mengambil data direct', error: err });
      if (!direct) return res.status(404).json({ message: 'Direct tidak ditemukan' });

      // Hanya cek status direct harus 'completed'
      if (direct.status !== 'completed') {
        return res.status(400).json({
          message: `Tidak dapat memverifikasi. Status direct sekarang '${direct.status}'.`
        });
      }

      // Update verifikasi admin tanpa peduli status sebelumnya
      await directModel.updateVerificationStatus(id, verification_status, verification_note);

      const msg =
        verification_status === 'verified'
          ? 'Verifikasi berhasil. Penjemputan disetujui oleh admin.'
          : 'Verifikasi ditolak. Penjemputan dibatalkan oleh admin.';

      res.status(200).json({
        message: msg,
        data: { id, verification_status, verification_note }
      });
    });
  } catch (err) {
    res.status(500).json({ message: 'Gagal memverifikasi penyelesaian direct', error: err });
  }
};

// === CANCEL DIRECT (oleh Admin) ===
const cancelDirect = (req, res) => {
  const directId = req.params.id;
  const adminId = req.session.user?.id;
  const { alasan } = req.body || {};

  if (!adminId) return res.status(401).json({ message: 'Akses ditolak: session tidak valid' });

  // Alasan wajib diisi
  if (!alasan || alasan.trim() === '') {
    return res.status(400).json({ message: 'Alasan pembatalan harus diisi' });
  }

  directModel.getDirectById(directId, (err, direct) => {
    if (err) return res.status(500).json({ message: 'Gagal mengambil data direct', error: err });
    if (!direct) return res.status(404).json({ message: 'Permintaan penjemputan tidak ditemukan' });

    // Validasi agar admin hanya bisa batalkan yang belum diverifikasi
    if (direct.verification_status === 'verified') {
      return res.status(400).json({ message: 'Permintaan sudah diverifikasi dan tidak dapat dibatalkan' });
    }

    // Jalankan pembatalan
    directModel.cancelDirect(directId, 'admin', alasan, (cancelErr) => {
      if (cancelErr) return res.status(500).json({ message: 'Gagal membatalkan permintaan penjemputan', error: cancelErr });

      return res.json({
        message: 'Permintaan penjemputan berhasil dibatalkan oleh admin',
        data: {
          id: directId,
          status: 'cancelled',
          cancelled_by: 'admin',
          verification_status: 'cancelled',
          alasan
        }
      });
    });
  });
};


module.exports = {
  registerIbuByAdmin,
  registerDriverByAdmin,
  approveUser,
  rejectUser,
  getUsersByRole,
  getAllUsers,
  getPendingUsers,
  getUserById,
  deleteUser,
  deleteAllUsers,
  updateUserById,
  getAllDirects,
  getDetailDirectById,
  verifyCompletion,
  cancelDirect
};
