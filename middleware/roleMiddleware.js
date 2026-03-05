const allowRoles = (...roles) => {
  return (req, res, next) => {
    // Memeriksa apakah role user ada di dalam daftar yang diperbolehkan
    if (!roles.includes(req.session.user.role)) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    next(); // Jika role cocok, lanjutkan ke middleware/route berikutnya
  };
};

module.exports = allowRoles;
