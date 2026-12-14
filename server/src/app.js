import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import logger from './utils/logger.js';
import { getRedisStatus } from './config/redis.js';
import { serveAvatarMiddleware } from './utils/avatarStorage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Build allowed CORS origins list (supports comma-separated CLIENT_URL for production + dev)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Enable CORS for frontend requests
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, healthchecks, mobile apps, same-origin proxy)
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS policy`), false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  })
);

// Built-in middleware to parse incoming JSON payloads and urlencoded data
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Serve persistent avatars (local disk fallback + MongoDB GridFS streaming)
app.get('/uploads/avatars/:filename', serveAvatarMiddleware);
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// HTTP request logging via Morgan -> Winston (excludes headers/body/secrets)
app.use(
  morgan(':method :url :status :res[content-length] - :response-time ms', {
    stream: logger.httpStream,
    skip: () => process.env.NODE_ENV === 'test',
  })
);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Contact Manager API is running smoothly',
    environment: process.env.NODE_ENV || 'development',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    cache: getRedisStatus(),
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Authentication Routes
app.use('/api/auth', authRoutes);

// Contact REST API Routes (Protected)
app.use('/api/contacts', contactRoutes);

// Follow-up Reminder Routes (Protected)
app.use('/api/reminders', reminderRoutes);

// Real Dashboard Statistics Routes (Protected)
app.use('/api/dashboard', dashboardRoutes);

// Catch-all 404 handler
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);

export default app;
