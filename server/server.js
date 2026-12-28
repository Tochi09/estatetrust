require('dotenv').config();
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const uploadDir = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const clientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin: clientOrigins.length ? clientOrigins : ['http://localhost:5173'],
  credentials: true,
}));
app.use(express.json());

let isConnected = false;
let connectionPromise;

const connectDB = async () => {
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }

  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return;
  }

  isConnected = false;
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI)
      .then(() => {
        isConnected = true;
      })
      .finally(() => {
        connectionPromise = undefined;
      });
  }
  await connectionPromise;
};

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/uploads', express.static(uploadDir));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/properties', require('./routes/propertyRoutes'));
app.use('/api/officer', require('./routes/officerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/negotiations', require('./routes/negotiationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.get('/', (req, res) => res.send('EstateTrust API Running'));

const PORT = process.env.PORT || 5000;
if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      console.log('MongoDB Connected Successfully');
      app.listen(PORT, () => console.log(`EstateTrust Server running on http://localhost:${PORT}`));
    })
    .catch((err) => console.error('MongoDB Connection Error:', err));
}

module.exports = app;

