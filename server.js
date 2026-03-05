const express = require('express');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const cookieParser = require('cookie-parser');
const cors = require('cors');
const cron = require('node-cron');
require('dotenv').config();

const autoCancelPendingDirects = require('./utils/autoCancelDirect');
const updateJanin = require('./utils/updateJanin');
const apiRoutes = require('./routes/api');
const constants = require('./utils/constants');
const db = require('./config/db'); // Tambah ini buat cek koneksi

const app = express();
const PORT = process.env.PORT || 5000;

// Konfigurasi koneksi database untuk session store
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'anjelika'
};

const sessionStore = new MySQLStore(dbConfig);

// CORS
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session
app.use(session({
  key: 'anjelika_session_cookie',
  secret: process.env.SESSION_SECRET || 'secret',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: constants.SESSION_TIMEOUT,
  }
}));

// Rate limiter untuk login
const loginLimiter = rateLimit({
  windowMs: constants.LOGIN_ATTEMPT_WINDOW,
  max: constants.MAX_LOGIN_ATTEMPTS,
  message: 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.',
  headers: true,
});
app.use('/api/auth/login', loginLimiter);

// Routes utama
app.use('/api', apiRoutes);

cron.schedule('*/5 * * * *', () => {
  autoCancelPendingDirects();
});

// Cron job update kandungan
cron.schedule('0 0 * * *', () => {
  console.log('Cron job: update usia kandungan ibu mulai...');
  updateJanin();
});

// Root endpoint
app.get('/', (req, res) => {
  res.send('🚀 Anjelika API is running!');
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal Server Error' });
});

// Jalankan server
app.listen(PORT, () => {
  console.log(`✅ Server berjalan di http://localhost:${PORT}`);

  // Tes koneksi DB
  db.query('SELECT 1', (err) => {
    if (err) console.error('❌ Koneksi DB gagal:', err);
    else console.log('✅ Koneksi DB berhasil!');
  });
});
