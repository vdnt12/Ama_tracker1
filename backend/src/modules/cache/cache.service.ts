import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly cache = new Map<string, { data: any; expiry: number }>();
  private readonly defaultTTL = 300; // 5 minutes in seconds

  constructor(private configService: ConfigService) {}

  async get<T>(key: string): Promise<T | null> {
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }

    if (Date.now() > cached.expiry) {
      this.cache.delete(key);
      return null;
    }

    this.logger.debug(`Cache hit for key: ${key}`);
    return cached.data as T;
  }

  async set<T>(key: string, data: T, ttl?: number): Promise<void> {
    const expiry = Date.now() + ((ttl || this.defaultTTL) * 1000);
    this.cache.set(key, { data, expiry });
    this.logger.debug(`Cache set for key: ${key} with TTL: ${ttl || this.defaultTTL}s`);
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
    this.logger.debug(`Cache deleted for key: ${key}`);
  }

  async deletePattern(pattern: string): Promise<void> {
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
    this.logger.debug(`Cache deleted for pattern: ${pattern}`);
  }

  async clear(): Promise<void> {
    this.cache.clear();
    this.logger.debug('Cache cleared');
  }

  // Cache key generators
  static generateSearchKey(query: string, limit: number, offset: number): string {
    return `search:${query}:${limit}:${offset}`;
  }

  static generateProductKey(productId: number): string {
    return `product:${productId}`;
  }

  static generateSellersKey(productId: number, sort?: string): string {
    return `sellers:${productId}:${sort || 'default'}`;
  }
}
