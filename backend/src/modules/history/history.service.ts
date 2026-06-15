import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceSnapshot } from './entities/price-snapshot.entity';

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(PriceSnapshot)
    private priceSnapshotRepository: Repository<PriceSnapshot>,
  ) {}

  async getPriceHistory(
    asin: string,
    range: '7d' | '30d' | '90d' | 'all' = '30d',
  ): Promise<PriceSnapshot[]> {
    const queryBuilder = this.priceSnapshotRepository
      .createQueryBuilder('snapshot')
      .where('snapshot.asin = :asin', { asin })
      .leftJoinAndSelect('snapshot.seller', 'seller')
      .orderBy('snapshot.snapshotAt', 'DESC');

    // Apply date range filter
    const now = new Date();
    let startDate: Date;

    switch (range) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
      default:
        startDate = new Date(0); // Beginning of time
    }

    queryBuilder.andWhere('snapshot.snapshotAt >= :startDate', { startDate });

    return await queryBuilder.getMany();
  }

  async getBuyBoxHistory(asin: string, range: '7d' | '30d' | '90d' | 'all' = '30d') {
    const snapshots = await this.getPriceHistory(asin, range);
    
    // Filter to only Buy Box winners and group by snapshot time
    const buyBoxSnapshots = snapshots.filter(s => s.isBuyBoxWinner);
    
    return buyBoxSnapshots.map(snapshot => ({
      timestamp: snapshot.snapshotAt,
      price: snapshot.totalPrice,
      sellerName: snapshot.seller?.name || 'Unknown',
      sellerId: snapshot.sellerId,
    }));
  }

  async getSellerPriceHistory(asin: string, sellerId: string, range: '7d' | '30d' | '90d' | 'all' = '30d') {
    const snapshots = await this.getPriceHistory(asin, range);
    
    const sellerSnapshots = snapshots.filter(s => s.sellerId === sellerId);
    
    return sellerSnapshots.map(snapshot => ({
      timestamp: snapshot.snapshotAt,
      price: snapshot.totalPrice,
      isBuyBoxWinner: snapshot.isBuyBoxWinner,
      stockStatus: snapshot.stockStatus,
    }));
  }
}
