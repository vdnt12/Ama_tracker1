import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BuyBoxService } from './buybox.service';
import { BuyBoxController } from './buybox.controller';
import { Listing } from '../products/entities/listing.entity';
import { Seller } from '../sellers/entities/seller.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Listing, Seller])],
  controllers: [BuyBoxController],
  providers: [BuyBoxService],
  exports: [BuyBoxService],
})
export class BuyBoxModule {}
