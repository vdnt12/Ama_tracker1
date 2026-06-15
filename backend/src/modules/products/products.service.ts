import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductListing } from './entities/product-listing.entity';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(ProductListing)
    private listingRepository: Repository<ProductListing>,
    private cacheService: CacheService,
  ) {}

  async findById(id: number): Promise<Product> {
    const cacheKey = CacheService.generateProductKey(id);
    const cached = await this.cacheService.get<Product>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const product = await this.productRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    await this.cacheService.set(cacheKey, product, 600);
    return product;
  }

  async findByAsin(asin: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { asin },
    });

    if (!product) {
      throw new NotFoundException(`Product with ASIN ${asin} not found`);
    }

    return product;
  }

  async getProductWithListings(id: number): Promise<any> {
    const cacheKey = CacheService.generateProductKey(id);
    const cached = await this.cacheService.get<any>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['listings', 'listings.seller'],
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const buyBoxListing = product.listings.find(l => l.isBuyBoxWinner);

    // Calculate best price from all listings
    const allPrices = product.listings.map(l => l.totalPrice);
    const bestPrice = allPrices.length > 0 ? Math.min(...allPrices) : null;

    const result = {
      ...product,
      buyBoxPrice: buyBoxListing?.totalPrice || bestPrice,
      buyBoxSeller: buyBoxListing?.seller || null,
      buyBoxRating: buyBoxListing?.seller?.rating || null,
      deliveryEstimate: buyBoxListing?.deliveryEstimate || null,
      bestPrice: bestPrice,
      sellerCount: product.listings.length,
    };

    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async getSellersForProduct(
    id: number,
    sort?: 'price' | 'rating' | 'delivery',
  ): Promise<ProductListing[]> {
    const cacheKey = CacheService.generateSellersKey(id, sort);
    const cached = await this.cacheService.get<ProductListing[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const queryBuilder = this.listingRepository
      .createQueryBuilder('listing')
      .where('listing.productId = :productId', { productId: id })
      .leftJoinAndSelect('listing.seller', 'seller');

    switch (sort) {
      case 'price':
        queryBuilder.orderBy('listing.totalPrice', 'ASC');
        break;
      case 'rating':
        queryBuilder.orderBy('seller.rating', 'DESC');
        break;
      case 'delivery':
        queryBuilder.orderBy('listing.deliveryDays', 'ASC');
        break;
      default:
        queryBuilder.orderBy('listing.isBuyBoxWinner', 'DESC').addOrderBy('listing.totalPrice', 'ASC');
    }

    const results = await queryBuilder.getMany();
    await this.cacheService.set(cacheKey, results, 300);
    return results;
  }

  async updateListingPrice(listingId: number, newPrice: number): Promise<ProductListing> {
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
      relations: ['seller'],
    });

    if (!listing) {
      throw new NotFoundException(`Listing with ID ${listingId} not found`);
    }

    listing.price = newPrice;
    listing.totalPrice = newPrice + listing.shippingCost;
    
    const updated = await this.listingRepository.save(listing);
    
    // Invalidate cache for this product
    await this.cacheService.delete(CacheService.generateProductKey(listing.productId));
    await this.cacheService.deletePattern(`sellers:${listing.productId}:*`);
    
    return updated;
  }

  async updateAllListingsForProduct(productId: number, listingsData: any[]): Promise<ProductListing[]> {
    // Delete existing listings for this product
    await this.listingRepository.delete({ productId });

    // Create new listings
    const newListings = listingsData.map(data => ({
      ...data,
      productId,
      totalPrice: data.price + (data.shippingCost || 0),
    }));

    const saved = await this.listingRepository.save(newListings);
    
    // Invalidate cache for this product
    await this.cacheService.delete(CacheService.generateProductKey(productId));
    await this.cacheService.deletePattern(`sellers:${productId}:*`);
    
    return saved;
  }

  async createProduct(productData: Partial<Product>): Promise<Product> {
    const product = this.productRepository.create(productData);
    return await this.productRepository.save(product);
  }

  async updateProduct(id: number, productData: Partial<Product>): Promise<Product> {
    await this.productRepository.update({ id }, productData);
    
    // Invalidate cache for this product
    await this.cacheService.delete(CacheService.generateProductKey(id));
    
    return await this.findById(id);
  }

  async createListing(listingData: Partial<ProductListing>): Promise<ProductListing> {
    const listing = this.listingRepository.create({
      ...listingData,
      totalPrice: (listingData.price || 0) + (listingData.shippingCost || 0),
    });
    const saved = await this.listingRepository.save(listing);
    
    // Invalidate cache for this product
    if (saved.productId) {
      await this.cacheService.delete(CacheService.generateProductKey(saved.productId));
      await this.cacheService.deletePattern(`sellers:${saved.productId}:*`);
    }
    
    return saved;
  }
}
