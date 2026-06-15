import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get(':id')
  async getProduct(@Param('id') id: string) {
    return await this.productsService.getProductWithListings(parseInt(id));
  }

  @Get(':id/sellers')
  async getSellers(
    @Param('id') id: string,
    @Query('sort') sort?: 'price' | 'rating' | 'delivery',
  ) {
    return await this.productsService.getSellersForProduct(parseInt(id), sort);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createProduct(@Body() productData: any) {
    return await this.productsService.createProduct(productData);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async updateProduct(@Param('id') id: string, @Body() productData: any) {
    return await this.productsService.updateProduct(parseInt(id), productData);
  }

  @Post(':id/listings')
  @UseGuards(JwtAuthGuard)
  async createListing(@Param('id') id: string, @Body() listingData: any) {
    return await this.productsService.createListing({
      ...listingData,
      productId: parseInt(id),
    });
  }
}
