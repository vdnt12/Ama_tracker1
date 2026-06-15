import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ProductsModule } from './modules/products/products.module';
import { SellersModule } from './modules/sellers/sellers.module';
import { UsersModule } from './modules/users/users.module';
import { SearchModule } from './modules/search/search.module';
import { BuyBoxModule } from './modules/buybox/buybox.module';
import { AuthModule } from './modules/auth/auth.module';
import { TrackingModule } from './modules/tracking/tracking.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { HistoryModule } from './modules/history/history.module';
import { RefreshModule } from './modules/refresh/refresh.module';
import { EmailModule } from './modules/email/email.module';
import { CacheModule } from './modules/cache/cache.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    ProductsModule,
    SellersModule,
    UsersModule,
    SearchModule,
    BuyBoxModule,
    AuthModule,
    TrackingModule,
    AlertsModule,
    HistoryModule,
    RefreshModule,
    EmailModule,
    CacheModule,
  ],
})
export class AppModule {}
