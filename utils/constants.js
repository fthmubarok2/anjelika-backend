module.exports = {
  CANCELLATION_WINDOW_DIRECT: 15,
  CANCELLATION_WINDOW_BOOKING: 60 * 60 * 1000,
  DRIVER_TIMEOUT_DIRECT: 5 * 60 * 1000,
  MAX_USIA_KANDUNGAN: 42,
  SESSION_TIMEOUT: 60 * 60 * 1000,
  MAX_LOGIN_ATTEMPTS: 20,
  LOGIN_ATTEMPT_WINDOW: 15 * 60 * 1000,
  RATE_LIMIT_TIMEOUT: 10 * 60 * 1000,
  MAX_BOOKING_VALIDATION_TIME: 60 * 60 * 1000,

  calculatePregnancyAge: (tanggalInputKandungan, currentDate = new Date()) => {
    const inputDate = new Date(tanggalInputKandungan);
    if (inputDate > currentDate) return { minggu: 0, hari: 0 };
    const diffTime = currentDate - inputDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    let minggu = Math.floor(diffDays / 7);
    let hari = diffDays % 7;
    if (minggu > 42) { minggu = 42; hari = 0; }
    return { minggu, hari };
  },

  processUserByRole: (user) => {
    const processedUser = { ...user };
    if (processedUser.role === 'ibu') {
      delete processedUser.driver_alamat;
      delete processedUser.driver_no_hp;
    } else if (processedUser.role === 'driver') {
      delete processedUser.nik;
      delete processedUser.alamat;
      delete processedUser.no_hp;
      delete processedUser.usia_kandungan_minggu;
      delete processedUser.usia_kandungan_hari;
    }
    return processedUser;
  },

  statusMessages: {
    'pending': 'Menunggu driver',
    'accepted': 'Menuju lokasi ibu',
    'in-progress': 'Tiba di lokasi ibu, menuju puskesmas',
    'completed': 'Ibu telah tiba di puskesmas',
    'rejected': 'Ditolak',
    'cancelled': 'Dibatalkan',
    'not-available': 'Tidak tersedia',
  },
};
