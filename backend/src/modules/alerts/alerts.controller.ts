import { Controller, Get, Patch, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  async getUserAlerts(
    @Request() req,
    @Query('unread') unread?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: string,
  ) {
    const options: any = {};
    if (unread === 'true') options.unreadOnly = true;
    if (type) options.alertType = type;
    if (limit) options.limit = parseInt(limit, 10);

    return await this.alertsService.getUserAlerts(req.user.userId, options);
  }

  @Get('unread-count')
  async getUnreadCount(@Request() req) {
    const count = await this.alertsService.getUnreadCount(req.user.userId);
    return { count };
  }

  @Patch(':id/read')
  async markAsRead(@Request() req, @Param('id') id: string) {
    await this.alertsService.markAsRead(req.user.userId, id);
    return { message: 'Alert marked as read' };
  }

  @Patch('read-all')
  async markAllAsRead(@Request() req) {
    await this.alertsService.markAllAsRead(req.user.userId);
    return { message: 'All alerts marked as read' };
  }
}
