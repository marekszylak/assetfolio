import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssetType } from '../generated/prisma';
import { PricingService } from '../pricing/pricing.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

/** Maximum number of unique assets per type within a single portfolio. */
const ASSET_LIMITS: Record<AssetType, number> = {
  [AssetType.STOCK]: 50,
  [AssetType.CRYPTO]: 30,
  [AssetType.CASH]: 15,
  [AssetType.METAL]: 4,
};

@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricingService: PricingService,
  ) {}

  /**
   * Verify the portfolio exists and belongs to the user.
   */
  private async verifyPortfolioOwnership(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { id: portfolioId },
    });
    if (!portfolio) throw new NotFoundException('Portfolio not found');
    if (portfolio.userId !== userId) throw new ForbiddenException();
    return portfolio;
  }

  async create(portfolioId: string, userId: string, dto: CreateAssetDto) {
    await this.verifyPortfolioOwnership(portfolioId, userId);

    const symbol = dto.symbol.toUpperCase();

    // Validate that the symbol exists in the external API
    const isValid = await this.pricingService.validateSymbol(dto.type, symbol);
    if (!isValid) {
      throw new BadRequestException(
        `Symbol "${symbol}" is not available for type ${dto.type}. Use GET /pricing/symbols?type=${dto.type} to see available symbols.`,
      );
    }

    // Check per-type limit
    const currentCount = await this.prisma.asset.count({
      where: { portfolioId, type: dto.type },
    });
    const limit = ASSET_LIMITS[dto.type];
    if (currentCount >= limit) {
      throw new BadRequestException(
        `Maximum of ${limit} ${dto.type} assets per portfolio reached.`,
      );
    }

    return this.prisma.asset.create({
      data: {
        portfolioId,
        type: dto.type,
        symbol,
        amount: dto.amount,
        purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : undefined,
        description: dto.description,
      },
    });
  }

  async update(
    portfolioId: string,
    assetId: string,
    userId: string,
    dto: UpdateAssetDto,
  ) {
    await this.verifyPortfolioOwnership(portfolioId, userId);
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, portfolioId },
    });
    if (!asset) throw new NotFoundException('Asset not found');

    // If symbol is being changed, validate the new one
    if (dto.symbol) {
      const type = dto.type ?? asset.type;
      const isValid = await this.pricingService.validateSymbol(
        type as AssetType,
        dto.symbol.toUpperCase(),
      );
      if (!isValid) {
        throw new BadRequestException(
          `Symbol "${dto.symbol}" is not available for type ${type}.`,
        );
      }
    }

    return this.prisma.asset.update({
      where: { id: assetId },
      data: {
        ...dto,
        symbol: dto.symbol?.toUpperCase() ?? asset.symbol,
        purchaseDate: dto.purchaseDate
          ? new Date(dto.purchaseDate)
          : undefined,
      },
    });
  }

  async remove(portfolioId: string, assetId: string, userId: string) {
    await this.verifyPortfolioOwnership(portfolioId, userId);
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, portfolioId },
    });
    if (!asset) throw new NotFoundException('Asset not found');
    return this.prisma.asset.delete({ where: { id: assetId } });
  }
}
