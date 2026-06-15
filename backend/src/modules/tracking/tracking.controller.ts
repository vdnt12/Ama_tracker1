import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { TrackingService } from './tracking.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/tracked-items')
@UseGuards(JwtAuthGuard)
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Post()
  async trackItem(@Request() req, @Body() body: { asin: string }) {
    return await this.trackingService.trackItem(req.user.userId, body.asin);
  }

  @Delete(':asin')
  async untrackItem(@Request() req, @Param('asin') asin: string) {
    await this.trackingService.untrackItem(req.user.userId, asin);
    return { message: 'Item untracked successfully' };
  }

  @Get()
  async getUserTrackedItems(@Request() req) {
    return await this.trackingService.getUserTrackedItems(req.user.userId);
  }

  @Get(':asin/status')
  async getTrackingStatus(@Request() req, @Param('asin') asin: string) {
    const isTracking = await this.trackingService.isTracking(req.user.userId, asin);
    return { isTracking };
  }
}
