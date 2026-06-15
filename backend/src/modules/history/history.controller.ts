import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { HistoryService } from './history.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/products/:asin/history')
@UseGuards(JwtAuthGuard)
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  async getPriceHistory(
    @Param('asin') asin: string,
    @Query('range') range: '7d' | '30d' | '90d' | 'all' = '30d',
  ) {
    return await this.historyService.getPriceHistory(asin, range);
  }

  @Get('buybox')
  async getBuyBoxHistory(
    @Param('asin') asin: string,
    @Query('range') range: '7d' | '30d' | '90d' | 'all' = '30d',
  ) {
    return await this.historyService.getBuyBoxHistory(asin, range);
  }

  @Get('seller/:sellerId')
  async getSellerPriceHistory(
    @Param('asin') asin: string,
    @Param('sellerId') sellerId: string,
    @Query('range') range: '7d' | '30d' | '90d' | 'all' = '30d',
  ) {
    return await this.historyService.getSellerPriceHistory(asin, sellerId, range);
  }
}
