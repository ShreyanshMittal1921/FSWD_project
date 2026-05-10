// index.js — The entry point of our Express server
// This file sets up the Express app, connects to MongoDB, and registers all routes

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config(); // Load .env variables into process.env

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const userRoutes = require('./routes/users');

const app = express();

// --- Security middleware ---
// helmet adds safe HTTP headers (prevents clickjacking, XSS, etc.)
app.use(helmet());

// CORS tells the browser: "this frontend is allowed to talk to this backend"
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true, // allow cookies / auth headers
}));

// Rate limiting: prevent abuse (max 100 requests per 15 min per IP)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests. Please try again later.' },
});
app.use('/api/', limiter);

// Body parser: lets us read JSON from request bodies (req.body)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- Routes ---
// All auth routes live at /api/auth (register, login, refresh)
app.use('/api/auth', authRoutes);
// All post routes live at /api/posts (create, nearby, feed, like, comment)
app.use('/api/posts', postRoutes);
// All user routes live at /api/users (profile, follow)
app.use('/api/users', userRoutes);

// Health check — useful to confirm server is running
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// --- Connect to MongoDB and start server ---
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB Atlas');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
