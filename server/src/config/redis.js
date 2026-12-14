import { createClient } from 'redis';
import logger from '../utils/logger.js';

let redisClient = null;
let redisReady = false;
let redisErrorLogged = false;

/**
 * Initialize optional Redis connection when REDIS_URL is configured.
 * Gracefully degrades to no-cache mode if Redis is unconfigured or unavailable.
 */
export const initRedis = async () => {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    logger.info('Redis caching disabled (REDIS_URL not set). Running in database-direct mode.');
    return false;
  }

  try {
    redisClient = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 3000,
        reconnectStrategy: (retries) => {
          if (retries > 2) {
            return false; // Stop reconnecting so app stays resilient without Redis
          }
          return Math.min(retries * 200, 1000);
        },
      },
    });

    redisClient.on('ready', () => {
      redisReady = true;
      redisErrorLogged = false;
      logger.info('Redis cache connected and ready.');
    });

    redisClient.on('end', () => {
      redisReady = false;
    });

    redisClient.on('error', (err) => {
      redisReady = false;
      if (!redisErrorLogged) {
        redisErrorLogged = true;
        logger.warn(`Redis unavailable (${err.message}). Continuing without cache.`);
      }
    });

    await redisClient.connect();
    return true;
  } catch (err) {
    redisReady = false;
    logger.warn(`Could not connect to Redis (${err.message}). Continuing without cache.`);
    return false;
  }
};

export const closeRedis = async () => {
  if (redisClient && redisClient.isOpen) {
    try {
      await redisClient.quit();
    } catch {
      // Ignore cleanup errors on shutdown
    }
  }
  redisReady = false;
  redisClient = null;
};

export const getRedisStatus = () => {
  if (!process.env.REDIS_URL) return 'disabled';
  return redisReady ? 'connected' : 'unavailable';
};

export const getDashboardCacheKey = (userId) => `dashboard:stats:${String(userId)}`;

export const getCache = async (key) => {
  if (!redisReady || !redisClient) return null;
  try {
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn(`Redis GET failed for key ${key}: ${err.message}`);
    return null;
  }
};

export const setCache = async (key, data, ttlSeconds = 60) => {
  if (!redisReady || !redisClient) return false;
  try {
    await redisClient.set(key, JSON.stringify(data), { EX: ttlSeconds });
    return true;
  } catch (err) {
    logger.warn(`Redis SET failed for key ${key}: ${err.message}`);
    return false;
  }
};

export const deleteCache = async (key) => {
  if (!redisReady || !redisClient) return false;
  try {
    await redisClient.del(key);
    return true;
  } catch (err) {
    logger.warn(`Redis DEL failed for key ${key}: ${err.message}`);
    return false;
  }
};

export const invalidateDashboardCache = async (userId) => {
  if (!userId) return false;
  return deleteCache(getDashboardCacheKey(userId));
};
