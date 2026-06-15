import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/entities/product.entity';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    private cacheService: CacheService,
  ) {}

  async search(query: string, limit: number = 20, offset: number = 0): Promise<Product[]> {
    if (!query || query.length < 2) {
      return [];
    }

    const cacheKey = CacheService.generateSearchKey(query, limit, offset);
    const cached = await this.cacheService.get<Product[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const searchTerm = `%${query}%`;

    const results = await this.productRepository
      .createQueryBuilder('product')
      .where('product.asin ILIKE :searchTerm', { searchTerm })
      .orWhere('product.title ILIKE :searchTerm', { searchTerm })
      .orWhere('product.brand ILIKE :searchTerm', { searchTerm })
      .orderBy('product.rating', 'DESC')
      .addOrderBy('product.reviewsCount', 'DESC')
      .limit(limit)
      .offset(offset)
      .getMany();

    await this.cacheService.set(cacheKey, results, 300); // Cache for 5 minutes
    return results;
  }

  async searchByASIN(asin: string): Promise<Product | null> {
    return await this.productRepository.findOne({
      where: { asin },
    });
  }

  async searchById(id: number): Promise<Product | null> {
    const cacheKey = CacheService.generateProductKey(id);
    const cached = await this.cacheService.get<Product>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const result = await this.productRepository.findOne({
      where: { id },
      relations: ['listings', 'listings.seller'],
    });

    if (result) {
      await this.cacheService.set(cacheKey, result, 600); // Cache for 10 minutes
    }
    
    return result;
  }
}
