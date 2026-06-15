import { Controller, Get, Post, Put, Body, Param, UseGuards } from '@nestjs/common';
import { SellersService } from './sellers.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/sellers')
@UseGuards(JwtAuthGuard)
export class SellersController {
  constructor(private readonly sellersService: SellersService) {}

  @Get(':id')
  async getSeller(@Param('id') id: string) {
    return await this.sellersService.findById(id);
  }

  @Post()
  async createSeller(@Body() sellerData: any) {
    return await this.sellersService.createSeller(sellerData);
  }

  @Put(':id')
  async updateSeller(@Param('id') id: string, @Body() sellerData: any) {
    return await this.sellersService.updateSeller(id, sellerData);
  }
}
