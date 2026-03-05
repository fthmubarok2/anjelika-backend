const verifySession = (req, res, next) => {
  // Periksa apakah ada sesi pengguna yang sudah login
  if (!req.session.user) {
    return res.status(401).json({ message: 'Anda harus login terlebih dahulu' });
  }
  
  // Menyimpan data pengguna dalam request agar bisa digunakan di controller
  req.user = req.session.user;  // Menyimpan data user yang ada dalam sesi
  
  // Lanjutkan ke middleware atau controller berikutnya
  next();
};

module.exports = verifySession;
