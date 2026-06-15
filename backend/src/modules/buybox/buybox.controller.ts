import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { BuyBoxService } from './buybox.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/buybox')
@UseGuards(JwtAuthGuard)
export class BuyBoxController {
  constructor(private readonly buyBoxService: BuyBoxService) {}

  @Get(':asin')
  async getBuyBoxWinner(@Param('asin') asin: string) {
    return await this.buyBoxService.getBuyBoxWinner(asin);
  }

  @Post(':asin/recompute')
  async recomputeBuyBox(@Param('asin') asin: string) {
    await this.buyBoxService.recomputeBuyBox(asin);
    return { message: 'Buy Box recomputed successfully' };
  }
}
