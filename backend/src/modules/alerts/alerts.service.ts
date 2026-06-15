import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from './entities/alert.entity';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private alertRepository: Repository<Alert>,
  ) {}

  async createAlert(
    userId: string,
    asin: string,
    alertType: string,
    message: string,
  ): Promise<Alert> {
    const alert = this.alertRepository.create({
      userId,
      asin,
      alertType,
      message,
    });
    return await this.alertRepository.save(alert);
  }

  async getUserAlerts(
    userId: string,
    options: { unreadOnly?: boolean; alertType?: string; limit?: number },
  ): Promise<Alert[]> {
    const queryBuilder = this.alertRepository
      .createQueryBuilder('alert')
      .where('alert.userId = :userId', { userId })
      .orderBy('alert.createdAt', 'DESC')
      .leftJoinAndSelect('alert.product', 'product');

    if (options.unreadOnly) {
      queryBuilder.andWhere('alert.isRead = :isRead', { isRead: false });
    }

    if (options.alertType) {
      queryBuilder.andWhere('alert.alertType = :alertType', { alertType: options.alertType });
    }

    if (options.limit) {
      queryBuilder.limit(options.limit);
    }

    return await queryBuilder.getMany();
  }

  async getUnreadCount(userId: string): Promise<number> {
    return await this.alertRepository.count({
      where: { userId, isRead: false },
    });
  }

  async markAsRead(userId: string, alertId: string): Promise<void> {
    const alert = await this.alertRepository.findOne({
      where: { id: alertId, userId },
    });

    if (alert) {
      alert.isRead = true;
      await this.alertRepository.save(alert);
    }
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.alertRepository.update(
      { userId, isRead: false },
      { isRead: true },
    );
  }
}
