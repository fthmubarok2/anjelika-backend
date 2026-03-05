const User = require('../models/User');
const constants = require('../utils/constants');  // Mengimpor constants.js untuk session timeout dan rate limiting

// Fungsi Login dengan pengecekan sesi aktif
const login = (req, res) => {
  const { email, password } = req.body;

  // Cek apakah sudah ada user login di session
  if (req.session.user) {
    return res.status(400).json({ message: 'Anda sudah login. Silakan logout terlebih dahulu sebelum login dengan akun lain.' });
  }

  // Cek apakah email ada di database menggunakan model User
  User.findByEmail(email)
    .then(async (user) => {
      if (!user) return res.status(401).json({ message: 'Email tidak ditemukan' });

      // Verifikasi password
      const match = await User.verifyPassword(password, user.password);
      if (!match) return res.status(401).json({ message: 'Password salah' });

      // Cek status akun (apakah approved?)
      if (user.status !== 'approved') {
        return res.status(403).json({ message: 'Akun belum disetujui oleh admin' });
      }

      // Simpan user ke dalam Sesi dengan waktu timeout
      req.session.user = { id: user.id, role: user.role, email: user.email };
      req.session.cookie.maxAge = constants.SESSION_TIMEOUT; // Set waktu timeout sesi berdasarkan constants

      // Membatasi percakapan login dengan menggunakan MAX_LOGIN_ATTEMPTS
      if (req.session.loginAttempts && req.session.loginAttempts >= constants.MAX_LOGIN_ATTEMPTS) {
        return res.status(429).json({ message: 'Terlalu banyak upaya login. Coba lagi setelah beberapa saat.' });
      }

      // Simpan percakapan login
      req.session.loginAttempts = (req.session.loginAttempts || 0) + 1;

      res.json({ message: 'Login berhasil' });
    })
    .catch((err) => res.status(500).json({ message: 'Error saat login', error: err }));
};

// Fungsi Logout dengan pengecekan sesi aktif
const logout = (req, res) => {
  if (!req.session.user) {
    return res.status(400).json({ message: 'Anda harus login terlebih dahulu.' });
  }

  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Gagal logout', error: err });
    }
    res.clearCookie('connect.sid'); // Hapus cookie session
    res.json({ message: 'Anda berhasil logout' });
  });
};

// Fungsi untuk memeriksa apakah rate limit tercapai
const checkRateLimit = (req, res, next) => {
  const { email } = req.body;

  if (req.session.loginAttempts && req.session.loginAttempts >= constants.MAX_LOGIN_ATTEMPTS) {
    return res.status(429).json({ message: 'Terlalu banyak upaya login. Silakan coba lagi setelah beberapa menit.' });
  }

  next();
};

module.exports = {
  login,
  logout,
  checkRateLimit,
};
