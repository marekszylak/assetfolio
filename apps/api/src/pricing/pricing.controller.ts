import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AssetType } from '../generated/prisma';
import { BatchQuoteDto } from './dto/batch-quote.dto';
import { PricingService } from './pricing.service';

@ApiTags('Pricing')
@ApiBearerAuth()
@Controller('pricing')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('symbols')
  @ApiOperation({ summary: 'Search available symbols for a given asset type' })
  @ApiQuery({ name: 'type', enum: AssetType })
  @ApiQuery({ name: 'search', required: false })
  searchSymbols(
    @Query('type') type: AssetType,
    @Query('search') search?: string,
  ) {
    return this.pricingService.searchSymbols(type, search);
  }

  @Post('quotes')
  @ApiOperation({ summary: 'Get batch price quotes for multiple assets' })
  getBatchQuotes(@Body() dto: BatchQuoteDto) {
    return this.pricingService.getBatchQuotes(dto.assets);
  }

  @Get('exchange-rate')
  @ApiOperation({ summary: 'Get exchange rate between two currencies' })
  @ApiQuery({ name: 'from', example: 'USD' })
  @ApiQuery({ name: 'to', example: 'EUR' })
  getExchangeRate(
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.pricingService.getExchangeRate(from, to);
  }

  @Get('portfolio-value/:portfolioId')
  @ApiOperation({ summary: 'Get total portfolio value in USD' })
  getPortfolioValue(
    @Param('portfolioId') portfolioId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.pricingService.getPortfolioValue(portfolioId, userId);
  }
}
