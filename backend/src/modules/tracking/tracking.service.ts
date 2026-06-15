import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrackedItem } from './entities/tracked-item.entity';

@Injectable()
export class TrackingService {
  constructor(
    @InjectRepository(TrackedItem)
    private trackedItemRepository: Repository<TrackedItem>,
  ) {}

  async trackItem(userId: string, asin: string): Promise<TrackedItem> {
    try {
      const trackedItem = this.trackedItemRepository.create({
        userId,
        asin,
      });
      return await this.trackedItemRepository.save(trackedItem);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictException('Item is already being tracked');
      }
      throw error;
    }
  }

  async untrackItem(userId: string, asin: string): Promise<void> {
    const result = await this.trackedItemRepository.delete({
      userId,
      asin,
    });

    if (result.affected === 0) {
      throw new NotFoundException('Tracked item not found');
    }
  }

  async getUserTrackedItems(userId: string): Promise<TrackedItem[]> {
    return await this.trackedItemRepository.find({
      where: { userId },
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }

  async isTracking(userId: string, asin: string): Promise<boolean> {
    const count = await this.trackedItemRepository.count({
      where: { userId, asin },
    });
    return count > 0;
  }
}
