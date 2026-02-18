import { Module } from '@nestjs/common';
import { PricingCacheService } from './cache/pricing-cache.service';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';
import { CoinGeckoProvider } from './providers/coingecko.provider';
import { FinnhubProvider } from './providers/finnhub.provider';
import { ExchangeRateProvider } from './providers/exchange-rate.provider';
import { GoldApiProvider } from './providers/goldapi.provider';

@Module({
  controllers: [PricingController],
  providers: [
    PricingCacheService,
    CoinGeckoProvider,
    ExchangeRateProvider,
    FinnhubProvider,
    GoldApiProvider,
    PricingService,
  ],
  exports: [PricingService],
})
export class PricingModule {}
