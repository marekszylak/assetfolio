import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateAssetDto } from './dto/create-asset.dto';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { PortfoliosService } from './portfolios.service';

@Controller('portfolios')
export class PortfoliosController {
  constructor(private readonly service: PortfoliosService) {}

  @Post()
  create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePortfolioDto,
  ) {
    return this.service.create(userId, dto);
  }

  @Get()
  findAll(@CurrentUser('userId') userId: string) {
    return this.service.findAll(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.service.findOne(id, userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdatePortfolioDto,
  ) {
    return this.service.update(id, userId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.service.remove(id, userId);
  }

  @Post(':id/assets')
  addAsset(
    @Param('id') portfolioId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateAssetDto,
  ) {
    return this.service.addAsset(portfolioId, userId, dto);
  }

  @Patch(':id/assets/:assetId')
  updateAsset(
    @Param('id') portfolioId: string,
    @Param('assetId') assetId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateAssetDto,
  ) {
    return this.service.updateAsset(portfolioId, assetId, userId, dto);
  }

  @Delete(':id/assets/:assetId')
  removeAsset(
    @Param('id') portfolioId: string,
    @Param('assetId') assetId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.removeAsset(portfolioId, assetId, userId);
  }
}
