import Redis from 'ioredis';
import { config } from './env';
import { logger } from '../utils/logger';

let redisClient: Redis | null = null;

export const getRedisClient = (): Redis | null => {
  if (!config.redis.url) {
    logger.warn('Redis URL not configured, Redis features disabled');
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(config.redis.url, {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    redisClient.on('connect', () => logger.info('Redis connected'));
    redisClient.on('error', (err) => logger.error('Redis error', err));
  }

  return redisClient;
};

export const connectRedis = async (): Promise<void> => {
  if (!config.redis.url) {
    logger.warn('Redis URL not configured, skipping Redis connection');
    return;
  }

  try {
    const client = getRedisClient();
    if (client) {
      await client.connect();
      logger.info('Redis connection established');
    }
  } catch (error) {
    logger.error('Failed to connect to Redis, continuing without Redis', error);
    // Don't throw - allow app to start without Redis
  }
};

export const disconnectRedis = async (): Promise<void> => {
  if (redisClient) {
    try {
      await redisClient.quit();
      redisClient = null;
    } catch (error) {
      logger.error('Error disconnecting from Redis', error);
    }
  }
};
