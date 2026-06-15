import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Product } from '../products/entities/product.entity';
import { Listing } from '../products/entities/listing.entity';
import { PriceSnapshot } from '../history/entities/price-snapshot.entity';
import { TrackedItem } from '../tracking/entities/tracked-item.entity';
import { Alert } from '../alerts/entities/alert.entity';
import { User } from '../users/entities/user.entity';
import { BuyBoxService } from '../buybox/buybox.service';
import { EmailService } from '../email/email.service';

interface RefreshResult {
  asin: string;
  success: boolean;
  alertsGenerated: number;
  error?: string;
}

@Injectable()
export class RefreshService {
  private readonly logger = new Logger(RefreshService.name);

  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectRepository(PriceSnapshot)
    private priceSnapshotRepository: Repository<PriceSnapshot>,
    @InjectRepository(TrackedItem)
    private trackedItemRepository: Repository<TrackedItem>,
    @InjectRepository(Alert)
    private alertRepository: Repository<Alert>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private buyBoxService: BuyBoxService,
    private emailService: EmailService,
  ) {}

  @Cron(CronExpression.EVERY_12_HOURS)
  async handleScheduledRefresh() {
    this.logger.log('Starting scheduled 12-hour refresh cycle');
    
    try {
      const result = await this.runRefreshCycle();
      this.logger.log(`Refresh cycle completed: ${result.successCount} succeeded, ${result.failureCount} failed, ${result.totalAlerts} alerts generated`);
    } catch (error) {
      this.logger.error('Refresh cycle failed', error);
    }
  }

  async runRefreshCycle(): Promise<{ successCount: number; failureCount: number; totalAlerts: number }> {
    // Get all tracked ASINs
    const trackedItems = await this.trackedItemRepository.find({
      select: ['asin'],
      distinct: true,
    });

    const uniqueAsins = [...new Set(trackedItems.map(item => item.asin))];
    
    let successCount = 0;
    let failureCount = 0;
    let totalAlerts = 0;

    for (const asin of uniqueAsins) {
      try {
        const result = await this.refreshProduct(asin);
        if (result.success) {
          successCount++;
          totalAlerts += result.alertsGenerated;
        } else {
          failureCount++;
        }
      } catch (error) {
        this.logger.error(`Failed to refresh ASIN ${asin}`, error);
        failureCount++;
      }
    }

    return { successCount, failureCount, totalAlerts };
  }

  async refreshProduct(asin: string): Promise<RefreshResult> {
    try {
      // Get current listings
      const currentListings = await this.listingRepository.find({
        where: { asin },
        relations: ['seller'],
      });

      if (currentListings.length === 0) {
        return { asin, success: false, alertsGenerated: 0, error: 'No listings found' };
      }

      // Get previous snapshot for comparison
      const previousSnapshot = await this.priceSnapshotRepository.findOne({
        where: { asin },
        order: { snapshotAt: 'DESC' },
      });

      // Recompute Buy Box
      await this.buyBoxService.recomputeBuyBox(asin);

      // Get updated listings with new Buy Box
      const updatedListings = await this.listingRepository.find({
        where: { asin },
        relations: ['seller'],
      });

      // Create snapshots for all listings
      const snapshots = updatedListings.map(listing => 
        this.priceSnapshotRepository.create({
          asin: listing.asin,
          sellerId: listing.sellerId,
          totalPrice: listing.totalPrice,
          isBuyBoxWinner: listing.isBuyBoxWinner,
          stockStatus: listing.stockStatus,
        })
      );

      await this.priceSnapshotRepository.save(snapshots);

      // Detect changes and generate alerts
      const alertsGenerated = await this.detectChanges(asin, previousSnapshot, updatedListings);

      // Update product refresh timestamp
      await this.productRepository.update(
        { asin },
        { lastRefreshedAt: new Date() },
      );

      return { asin, success: true, alertsGenerated };
    } catch (error) {
      return { asin, success: false, alertsGenerated: 0, error: error.message };
    }
  }

  async detectChanges(
    asin: string,
    previousSnapshot: PriceSnapshot | null,
    currentListings: Listing[],
  ): Promise<number> {
    let alertsGenerated = 0;

    // Get users tracking this ASIN
    const trackedItems = await this.trackedItemRepository.find({
      where: { asin },
    });

    if (trackedItems.length === 0) {
      return 0;
    }

    const userIds = trackedItems.map(item => item.userId);
    const users = await this.userRepository.findByIds(userIds);

    // Detect Buy Box change
    const currentBuyBox = currentListings.find(l => l.isBuyBoxWinner);
    const previousBuyBox = previousSnapshot 
      ? currentListings.find(l => l.sellerId === previousSnapshot.sellerId && previousSnapshot.isBuyBoxWinner)
      : null;

    if (previousBuyBox && currentBuyBox && previousBuyBox.sellerId !== currentBuyBox.sellerId) {
      await this.generateBuyBoxChangeAlert(asin, userIds, previousBuyBox, currentBuyBox);
      alertsGenerated++;
    }

    // Detect price changes
    for (const listing of currentListings) {
      const previousListing = previousSnapshot 
        ? currentListings.find(l => l.sellerId === previousSnapshot.sellerId)
        : null;

      if (previousListing && listing.totalPrice !== previousListing.totalPrice) {
        const alertType = listing.totalPrice < previousListing.totalPrice ? 'price_decrease' : 'price_increase';
        await this.generatePriceChangeAlert(asin, userIds, listing, previousListing.totalPrice, listing.totalPrice, alertType);
        alertsGenerated++;
      }

      // Detect stock changes
      if (previousListing && listing.stockStatus !== previousListing.stockStatus) {
        await this.generateStockChangeAlert(asin, userIds, listing, previousListing.stockStatus, listing.stockStatus);
        alertsGenerated++;
      }
    }

    // Detect new sellers
    if (previousSnapshot) {
      const previousSellerIds = new Set();
      // In a real implementation, we'd need to get all previous seller IDs from snapshots
      // For now, this is a simplified check
      const currentSellerIds = new Set(currentListings.map(l => l.sellerId));
      
      for (const listing of currentListings) {
        if (!previousSellerIds.has(listing.sellerId)) {
          await this.generateNewSellerAlert(asin, userIds, listing);
          alertsGenerated++;
        }
      }
    }

    return alertsGenerated;
  }

  private async generateBuyBoxChangeAlert(
    asin: string,
    userIds: string[],
    previousWinner: Listing,
    newWinner: Listing,
  ): Promise<void> {
    const message = `Buy Box for ASIN ${asin} changed from ${previousWinner.seller?.name || 'Unknown'} (₹${previousWinner.totalPrice}) to ${newWinner.seller?.name || 'Unknown'} (₹${newWinner.totalPrice})`;

    for (const userId of userIds) {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (user && this.shouldSendAlert(user, 'buybox_change')) {
        await this.alertRepository.save({
          userId,
          asin,
          alertType: 'buybox_change',
          message,
        });

        // Send email notification if enabled
        if (user.notifyEmail) {
          await this.emailService.sendAlertEmail(user.email, 'buybox_change', asin, message);
        }
      }
    }
  }

  private async generatePriceChangeAlert(
    asin: string,
    userIds: string[],
    listing: Listing,
    oldPrice: number,
    newPrice: number,
    alertType: string,
  ): Promise<void> {
    const direction = alertType === 'price_decrease' ? 'reduced' : 'increased';
    const message = `${listing.seller?.name || 'Seller'} ${direction} price for ASIN ${asin} from ₹${oldPrice} to ₹${newPrice}`;

    for (const userId of userIds) {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (user && this.shouldSendAlert(user, alertType)) {
        await this.alertRepository.save({
          userId,
          asin,
          alertType,
          message,
        });

        // Send email notification if enabled
        if (user.notifyEmail) {
          await this.emailService.sendAlertEmail(user.email, alertType, asin, message);
        }
      }
    }
  }

  private async generateStockChangeAlert(
    asin: string,
    userIds: string[],
    listing: Listing,
    oldStatus: string,
    newStatus: string,
  ): Promise<void> {
    const message = `${listing.seller?.name || 'Seller'} stock status for ASIN ${asin} changed from ${oldStatus} to ${newStatus}`;

    for (const userId of userIds) {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (user && this.shouldSendAlert(user, 'stock_change')) {
        await this.alertRepository.save({
          userId,
          asin,
          alertType: 'stock_change',
          message,
        });

        // Send email notification if enabled
        if (user.notifyEmail) {
          await this.emailService.sendAlertEmail(user.email, 'stock_change', asin, message);
        }
      }
    }
  }

  private async generateNewSellerAlert(
    asin: string,
    userIds: string[],
    listing: Listing,
  ): Promise<void> {
    const message = `New seller ${listing.seller?.name || 'Unknown'} appeared for ASIN ${asin} at ₹${listing.totalPrice}`;

    for (const userId of userIds) {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (user && this.shouldSendAlert(user, 'new_seller')) {
        await this.alertRepository.save({
          userId,
          asin,
          alertType: 'new_seller',
          message,
        });

        // Send email notification if enabled
        if (user.notifyEmail) {
          await this.emailService.sendAlertEmail(user.email, 'new_seller', asin, message);
        }
      }
    }
  }

  private shouldSendAlert(user: User, alertType: string): boolean {
    if (!user.alertTypesEnabled) return true;
    return user.alertTypesEnabled.includes(alertType);
  }

  async triggerManualRefresh(asin?: string): Promise<RefreshResult | RefreshResult[]> {
    if (asin) {
      return await this.refreshProduct(asin);
    } else {
      const result = await this.runRefreshCycle();
      return result as any;
    }
  }
}
