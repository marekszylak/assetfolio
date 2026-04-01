import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  constructor(private readonly config: ConfigService) {
    this.client = new Redis({
      host: this.config.get<string>('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        return Math.min(times * 200, 5000);
      },
      lazyConnect: true,
    });
    // Prevent unhandled 'error' event spam when Redis is unreachable
    this.client.on('error', () => {});
  }

  async onModuleInit() {
    try {
      await this.client.connect();
      this.logger.log('Redis connected');
    } catch (err) {
      this.logger.error(
        'Redis connection failed – falling back to no-cache',
        err,
      );
    }
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  get isConnected(): boolean {
    return this.client.status === 'ready';
  }

  /**
   * Get a JSON-serialised value from Redis.
   * Returns null on miss, expiry, or connection failure.
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.isConnected) return null;
    try {
      const raw = await this.client.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  /**
   * Set a JSON value in Redis with a TTL in seconds.
   */
  async set<T>(key: string, data: T, ttlSeconds: number): Promise<void> {
    if (!this.isConnected) return;
    try {
      await this.client.set(
        key,
        JSON.stringify(data),
        'EX',
        Math.round(ttlSeconds),
      );
    } catch (err) {
      this.logger.warn(`Redis SET failed for key "${key}"`, err);
    }
  }

  /**
   * Delete a key.
   */
  async del(key: string): Promise<void> {
    if (!this.isConnected) return;
    try {
      await this.client.del(key);
    } catch {
      // swallow
    }
  }

  /**
   * Get the raw ioredis client for advanced operations.
   */
  getClient(): Redis {
    return this.client;
  }
}
