const path = require('path');

// Load server/.env regardless of the directory the process is started from.
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');

const { connectDB } = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const orderRoutes = require('./routes/orderRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const contactRoutes = require('./routes/contactRoutes');
const userRoutes = require('./routes/userRoutes');

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_DIR = path.join(__dirname, '..', 'client');

if (!process.env.JWT_SECRET) {
  console.warn('[warn] JWT_SECRET is not set. Using an insecure development secret.');
}

const app = express();

// CORS: allow a comma-separated allow-list, otherwise every origin.
const origins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origins.length ? origins : true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Uploaded product images (written by Multer / seed.js).
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), { maxAge: '7d', fallthrough: true })
);

// Health check for uptime monitors and quick local verification.
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// REST API.
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/users', userRoutes);

// Static HTML/CSS/JS frontend (client/ is the web root).
app.use(express.static(CLIENT_DIR, { extensions: ['html'] }));

app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`\n  NovaCart is running at http://localhost:${PORT}`);
    console.log(`  Storefront : http://localhost:${PORT}/`);
    console.log(`  Admin panel: http://localhost:${PORT}/admin/login.html\n`);
  });

  const shutdown = (signal) => {
    console.log(`\n[server] ${signal} received, shutting down...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((error) => {
    console.error('[server] Failed to start:', error.message);
    process.exit(1);
  });
}

module.exports = app;
