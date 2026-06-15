import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistoryService } from './history.service';
import { HistoryController } from './history.controller';
import { PriceSnapshot } from './entities/price-snapshot.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PriceSnapshot])],
  controllers: [HistoryController],
  providers: [HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
