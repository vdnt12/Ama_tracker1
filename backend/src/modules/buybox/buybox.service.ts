import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../products/entities/listing.entity';
import { Seller } from '../sellers/entities/seller.entity';

@Injectable()
export class BuyBoxService {
  private readonly logger = new Logger(BuyBoxService.name);

  constructor(
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectRepository(Seller)
    private sellerRepository: Repository<Seller>,
  ) {}

  async recomputeBuyBox(asin: string): Promise<void> {
    const listings = await this.listingRepository.find({
      where: { asin },
      relations: ['seller'],
    });

    // Filter out out-of-stock listings
    const inStockListings = listings.filter(
      listing => listing.stockStatus !== 'out_of_stock',
    );

    if (inStockListings.length === 0) {
      this.logger.warn(`No in-stock listings for ASIN ${asin}`);
      return;
    }

    // Calculate scores for each listing
    const scoredListings = await Promise.all(
      inStockListings.map(async listing => {
        const seller = listing.seller;
        const score = this.calculateBuyBoxScore(listing, seller);
        return { listing, score };
      }),
    );

    // Sort by score (lower is better)
    scoredListings.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      // Tie-breaker: higher trust score
      if (b.listing.seller.trustScore !== a.listing.seller.trustScore) {
        return b.listing.seller.trustScore - a.listing.seller.trustScore;
      }
      // Second tie-breaker: lower price
      return a.listing.totalPrice - b.listing.totalPrice;
    });

    // Update Buy Box winner
    const winner = scoredListings[0].listing;

    // Reset all Buy Box flags
    await this.listingRepository.update(
      { asin },
      { isBuyBoxWinner: false },
    );

    // Set new winner
    await this.listingRepository.update(
      { id: winner.id },
      { isBuyBoxWinner: true },
    );

    this.logger.log(`Buy Box recomputed for ASIN ${asin}: Winner is ${winner.seller.name} (₹${winner.totalPrice})`);
  }

  private calculateBuyBoxScore(listing: Listing, seller: Seller): number {
    // Default weights from environment or use defaults
    const W_PRICE = parseFloat(process.env.BUY_BOX_WEIGHT_PRICE) || 0.5;
    const W_RATING = parseFloat(process.env.BUY_BOX_WEIGHT_RATING) || 0.2;
    const W_DELIVERY = parseFloat(process.env.BUY_BOX_WEIGHT_DELIVERY) || 0.15;
    const W_TRUST = parseFloat(process.env.BUY_BOX_WEIGHT_TRUST) || 0.15;

    // Get all listings for normalization (simplified - in production you'd cache this)
    // For now, we'll use simple normalization within the listing itself

    // Normalize price (0-1, where 1 is best/lowest price)
    const normalizedPrice = this.normalizeValue(listing.totalPrice, 0, 100000);
    
    // Normalize rating (0-1, where 1 is best/highest rating)
    const normalizedRating = seller.rating / 5;
    
    // Normalize delivery (0-1, where 1 is best/fastest)
    const normalizedDelivery = listing.deliveryDays 
      ? this.normalizeValue(listing.deliveryDays, 0, 30)
      : 0.5;
    
    // Normalize trust score (0-1, where 1 is best/highest)
    const normalizedTrust = seller.trustScore / 100;

    // Calculate weighted score (lower is better)
    const score = 
      (W_PRICE * (1 - normalizedPrice)) +
      (W_RATING * (1 - normalizedRating)) +
      (W_DELIVERY * (1 - normalizedDelivery)) +
      (W_TRUST * (1 - normalizedTrust));

    return score;
  }

  private normalizeValue(value: number, min: number, max: number): number {
    if (max === min) return 0.5;
    return Math.max(0, Math.min(1, (value - min) / (max - min)));
  }

  async getBuyBoxWinner(asin: string): Promise<Listing | null> {
    return await this.listingRepository.findOne({
      where: { asin, isBuyBoxWinner: true },
      relations: ['seller'],
    });
  }
}
