import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RefreshService } from './refresh.service';
import { RefreshController } from './refresh.controller';
import { Product } from '../products/entities/product.entity';
import { Listing } from '../products/entities/listing.entity';
import { PriceSnapshot } from '../history/entities/price-snapshot.entity';
import { TrackedItem } from '../tracking/entities/tracked-item.entity';
import { Alert } from '../alerts/entities/alert.entity';
import { User } from '../users/entities/user.entity';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      Listing,
      PriceSnapshot,
      TrackedItem,
      Alert,
      User,
    ]),
    EmailModule,
  ],
  controllers: [RefreshController],
  providers: [RefreshService],
  exports: [RefreshService],
})
export class RefreshModule {}
