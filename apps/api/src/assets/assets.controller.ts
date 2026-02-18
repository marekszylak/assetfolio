import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AssetsService } from './assets.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

@ApiTags('Assets')
@ApiBearerAuth()
@Controller('portfolios/:id/assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Post()
  @ApiOperation({ summary: 'Add an asset to a portfolio' })
  create(
    @Param('id') portfolioId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateAssetDto,
  ) {
    return this.assetsService.create(portfolioId, userId, dto);
  }

  @Patch(':assetId')
  @ApiOperation({ summary: 'Update an asset' })
  update(
    @Param('id') portfolioId: string,
    @Param('assetId') assetId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateAssetDto,
  ) {
    return this.assetsService.update(portfolioId, assetId, userId, dto);
  }

  @Delete(':assetId')
  @ApiOperation({ summary: 'Delete an asset' })
  remove(
    @Param('id') portfolioId: string,
    @Param('assetId') assetId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.assetsService.remove(portfolioId, assetId, userId);
  }
}
