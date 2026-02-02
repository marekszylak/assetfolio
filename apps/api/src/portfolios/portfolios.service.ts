import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from './../prisma/prisma.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';

@Injectable()
export class PortfoliosService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreatePortfolioDto) {
    return this.prisma.portfolio.create({
      data: { name: dto.name, userId },
    });
  }

  async findAll(userId: string) {
    return this.prisma.portfolio.findMany({
      where: { userId },
      include: { assets: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { id },
      include: { assets: true },
    });
    if (!portfolio) throw new NotFoundException('Portfolio not found');
    if (portfolio.userId !== userId) throw new ForbiddenException();
    return portfolio;
  }

  async update(id: string, userId: string, dto: UpdatePortfolioDto) {
    await this.findOne(id, userId);
    return this.prisma.portfolio.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId);
    return this.prisma.portfolio.delete({ where: { id } });
  }

  // --- Assets ---

  async addAsset(portfolioId: string, userId: string, dto: CreateAssetDto) {
    await this.findOne(portfolioId, userId);
    return this.prisma.asset.create({
      data: {
        portfolioId,
        type: dto.type,
        symbol: dto.symbol,
        amount: dto.amount,
        currency: dto.currency ?? 'USD',
        description: dto.description,
      },
    });
  }

  async updateAsset(
    portfolioId: string,
    assetId: string,
    userId: string,
    dto: UpdateAssetDto,
  ) {
    await this.findOne(portfolioId, userId);
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, portfolioId },
    });
    if (!asset) throw new NotFoundException('Asset not found');
    return this.prisma.asset.update({
      where: { id: assetId },
      data: dto,
    });
  }

  async removeAsset(portfolioId: string, assetId: string, userId: string) {
    await this.findOne(portfolioId, userId);
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, portfolioId },
    });
    if (!asset) throw new NotFoundException('Asset not found');
    return this.prisma.asset.delete({ where: { id: assetId } });
  }
}
