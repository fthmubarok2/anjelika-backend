// controllers/driverController.js
const driverModel = require('../models/Driver');
const User = require('../models/User');
const directModel = require('../models/Direct');
const constants = require('../utils/constants');

// === REGISTER DRIVER ===
const registerDriver = async (req, res) => {
  const { nama, email, password, alamat, no_hp } = req.body;
  if (!nama || !email || !password || !alamat || !no_hp) {
    return res.status(400).json({ message: 'Semua field harus diisi.' });
  }

  try {
    if (await User.findByEmail(email))
      return res.status(400).json({ message: 'Email sudah terdaftar' });

    const hashedPassword = await User.hashPassword(password);
    const userId = await driverModel.createUser(nama, email, hashedPassword);
    await driverModel.createDriver(userId, alamat, no_hp);

    res.status(201).json({ message: 'Registrasi driver berhasil, menunggu persetujuan admin' });
  } catch (error) {
    res.status(500).json({ message: 'Error saat registrasi driver', error: error.message || error });
  }
};

// === GET PROFILE DRIVER ===
const getProfileDriver = async (req, res) => {
  const userId = req.session.user.id;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    const driverDetails = await driverModel.getDetailByUserId(userId);
    res.json({ ...user, ...driverDetails });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil profil driver', error: error.message || error });
  }
};

// === UPDATE PROFILE DRIVER ===
const updateProfileDriver = async (req, res) => {
  const userId = req.session.user.id;
  const { nama, email, alamat, no_hp } = req.body;

  try {
    await driverModel.updateUserById(userId, nama, email);
    await driverModel.updateDriverByUserId(userId, alamat, no_hp);
    res.json({ message: 'Profil driver berhasil diperbarui' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal memperbarui profil driver', error: error.message || error });
  }
};

// === GET DIRECTS UNTUK DRIVER ===
const getIncomingDirects = (req, res) => {
  const driverId = req.session.user.id;

  directModel.getAllDirects((err, directs) => {
    if (err) {
      return res.status(500).json({ 
        message: 'Gagal mengambil data penjemputan', 
        error: err 
      });
    }

    // 1. Cek apakah driver punya tugas aktif
    const activeTasks = directs.filter(d => 
      d.driver_user_id === driverId &&
      (['accepted', 'in-progress'].includes(d.status) || 
      (d.status === 'completed' && d.verification_status !== 'verified'))
    );

    if (activeTasks.length > 0) {
      const result = activeTasks.map(d => ({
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
        } : null
      }));

      return res.json({ 
        message: 'Anda sedang menjalankan tugas aktif', 
        data: result 
      });
    }

    // 2. Jika tidak ada tugas aktif, tampilkan request pending
    const pending = directs.filter(d => d.status === 'pending' && !d.driver_user_id);

    if (pending.length === 0) {
      return res.json({ 
        message: 'Tidak ada permintaan penjemputan', 
        data: [] 
      });
    }

    const result = pending.map(d => ({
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
      } : null
    }));

    res.json({ 
      message: 'Daftar permintaan penjemputan yang tersedia', 
      data: result 
    });
  });
};



// === ACCEPT DIRECT ===
const acceptDirect = (req, res) => {
  const directId = req.params.id;
  const driverId = req.session.user.id;

  directModel.getDirectById(directId, (err, direct) => {
    if (err) return res.status(500).json({ message: 'Gagal mengambil data penjemputan', error: err });
    if (!direct) return res.status(404).json({ message: 'Permintaan penjemputan tidak ditemukan' });

    if (direct.status !== 'pending') {
      return res.status(400).json({ message: 'Permintaan ini sudah tidak tersedia' });
    }

    if (direct.driver_id && direct.driver_id !== driverId) {
      return res.status(400).json({ message: 'Permintaan ini sudah diambil oleh driver lain' });
    }

    // cek apakah driver sibuk
    const isBusy = direct.status === 'accepted' || direct.status === 'in-progress';
    directModel.isDriverBusy(driverId, (busyErr, busy) => {
      if (busyErr) return res.status(500).json({ message: 'Gagal memeriksa tugas aktif', error: busyErr });
      if (busy) return res.status(400).json({ message: 'Anda masih memiliki tugas aktif' });

      directModel.acceptDirect(directId, driverId, (acceptErr) => {
        if (acceptErr) return res.status(500).json({ message: 'Gagal menerima permintaan', error: acceptErr });
        res.json({ message: 'Permintaan penjemputan berhasil diterima' });
      });
    });
  });
};

// === REJECT DIRECT ===
const rejectDirect = (req, res) => {
  const directId = req.params.id;
  const driverId = req.session.user?.id;
  const { alasan } = req.body || {};

  if (!driverId) return res.status(401).json({ message: 'Akses ditolak: session tidak valid' });

  directModel.getDirectById(directId, (err, direct) => {
    if (err) return res.status(500).json({ message: 'Gagal mengambil data direct', error: err });
    if (!direct) return res.status(404).json({ message: 'Permintaan penjemputan tidak ditemukan' });

    if (direct.status !== 'pending') {
      return res.status(400).json({ message: `Permintaan dengan status '${direct.status}' tidak dapat ditolak` });
    }

    if (direct.driver_id && direct.driver_id !== driverId) {
      return res.status(403).json({ message: 'Anda tidak berhak menolak permintaan ini' });
    }

    directModel.rejectDirect(directId, (rejectErr) => {
      if (rejectErr) return res.status(500).json({ message: 'Gagal menolak permintaan', error: rejectErr });
      return res.json({ message: 'Permintaan penjemputan berhasil ditolak', data: { id: directId, status: 'rejected', alasan: alasan || null } });
    });
  });
};

// === CONFIRM DIRECT STEP ===
const confirmDirectStep = (req, res) => {
  const directId = req.params.id;
  const { status } = req.body;
  const driverId = req.session.user.id;

  if (!status) return res.status(400).json({ message: 'Status harus diberikan' });

  const order = ['pending', 'accepted', 'in-progress', 'completed', 'rejected', 'cancelled', 'not-available'];
  const allowedByDriver = {
    accepted: ['in-progress'],
    'in-progress': ['completed']
  };

  directModel.getDirectById(directId, (err, direct) => {
    if (err) return res.status(500).json({ message: 'Gagal mengambil data direct', error: err });
    if (!direct) return res.status(404).json({ message: 'Data direct tidak ditemukan' });

    if (direct.driver_id !== driverId) {
      return res.status(403).json({ message: 'Anda tidak berhak memperbarui penjemputan ini' });
    }

    const currentStatus = direct.status;
    const currentIdx = order.indexOf(currentStatus);
    const newIdx = order.indexOf(status);

    if (newIdx === -1) return res.status(400).json({ message: 'Status tujuan tidak dikenal' });
    if (newIdx <= currentIdx) return res.status(400).json({ message: `Perubahan status mundur atau identik tidak diizinkan (dari '${currentStatus}' ke '${status}')` });

    const allowedNext = allowedByDriver[currentStatus] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({ message: `Perubahan status dari '${currentStatus}' ke '${status}' tidak diizinkan oleh driver` });
    }

    directModel.updateDirectStatus(directId, status, (updateErr) => {
      if (updateErr) return res.status(500).json({ message: 'Gagal memperbarui status direct', error: updateErr });
      return res.json({ message: `Status direct berhasil diperbarui dari '${currentStatus}' ke '${status}'` });
    });
  });
};

// === GET DETAIL DIRECT BY ID (Driver) ===
const getDetailDirectById = (req, res) => {
  const directId = parseInt(req.params.id);
  const driverId = req.session.user.id;

  directModel.getAllDirects((err, directs) => {
    if (err) return res.status(500).json({ message: 'Gagal mengambil data penjemputan', error: err });

    const d = directs.find(item => item.direct_id === directId);
    if (!d) return res.status(404).json({ message: 'Permintaan penjemputan tidak ditemukan' });
    if (d.driver_user_id !== driverId) return res.status(403).json({ message: 'Anda tidak berhak melihat data ini' });

    const result = {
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
    };

    res.json(result);
  });
};




module.exports = {
  registerDriver,
  getProfileDriver,
  updateProfileDriver,
  getIncomingDirects,
  acceptDirect,
  rejectDirect,
  confirmDirectStep,
  getDetailDirectById
};
