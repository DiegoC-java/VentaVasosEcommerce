import Redis from 'ioredis';

const globalForRedis = global as unknown as { redis: Redis | null };

let redisInstance: Redis | null = null;

export function getRedis(): Redis {
  if (redisInstance) {
    return redisInstance;
  }

  if (globalForRedis.redis) {
    redisInstance = globalForRedis.redis;
    return redisInstance;
  }

  redisInstance = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    retryStrategy: (times) => {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
    enableOfflineQueue: true,
    lazyConnect: true, // No conectar inmediatamente
  });

  redisInstance.on('error', (err) => {
    // Solo loguear en runtime, no durante build
    if (process.env.NODE_ENV !== 'production' || process.env.REDIS_HOST) {
      console.error('Redis error:', err);
    }
  });

  redisInstance.on('connect', () => {
    console.log('✓ Redis conectado');
  });

  if (process.env.NODE_ENV !== 'production') {
    globalForRedis.redis = redisInstance;
  }

  return redisInstance;
}

// Export con Proxy para lazy loading
export const redis = new Proxy({} as Redis, {
  get(_target, prop) {
    return getRedis()[prop as keyof Redis];
  }
});
