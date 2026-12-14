import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initRedis, closeRedis } from './config/redis.js';
import logger from './utils/logger.js';

// Load environment variables from .env file
dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas / Local MongoDB and optional Redis cache, then start server
const startServer = async () => {
  await connectDB();
  await initRedis();

  const server = app.listen(PORT, () => {
    logger.info(`Contact Manager Server running on port ${PORT}`, {
      environment: process.env.NODE_ENV || 'development',
      healthEndpoint: `http://localhost:${PORT}/api/health`,
    });
  });

  const gracefulShutdown = async (signal) => {
    logger.info(`${signal} received. Shutting down server gracefully...`);
    await closeRedis();
    server.close(() => {
      logger.info('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

startServer();
