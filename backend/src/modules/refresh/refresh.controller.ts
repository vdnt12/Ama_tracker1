import { Controller, Post, Body, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { RefreshService } from './refresh.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/internal/refresh')
@UseGuards(JwtAuthGuard)
export class RefreshController {
  constructor(private readonly refreshService: RefreshService) {}

  @Post('cycle')
  @HttpCode(HttpStatus.OK)
  async triggerRefreshCycle(@Request() req) {
    // In production, you might want to add admin role check here
    const result = await this.refreshService.triggerManualRefresh();
    return {
      message: 'Refresh cycle triggered',
      result,
    };
  }

  @Post('product')
  @HttpCode(HttpStatus.OK)
  async refreshSingleProduct(@Body() body: { asin: string }) {
    const result = await this.refreshService.triggerManualRefresh(body.asin);
    return {
      message: 'Product refresh triggered',
      result,
    };
  }
}
