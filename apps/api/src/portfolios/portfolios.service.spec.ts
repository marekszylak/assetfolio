import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PortfoliosService } from './portfolios.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  portfolio: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  asset: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('PortfoliosService', () => {
  let service: PortfoliosService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfoliosService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PortfoliosService>(PortfoliosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a portfolio', async () => {
      const userId = 'user-1';
      const dto = { name: 'My Portfolio' };
      const created = { id: 'p1', name: dto.name, userId, createdAt: new Date(), updatedAt: new Date() };

      mockPrisma.portfolio.create.mockResolvedValue(created);

      const result = await service.create(userId, dto);
      expect(result).toEqual(created);
      expect(mockPrisma.portfolio.create).toHaveBeenCalledWith({
        data: { name: dto.name, userId },
      });
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when portfolio does not exist', async () => {
      mockPrisma.portfolio.findUnique.mockResolvedValue(null);

      await expect(service.findOne('p1', 'user-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when portfolio belongs to another user', async () => {
      mockPrisma.portfolio.findUnique.mockResolvedValue({
        id: 'p1',
        userId: 'other-user',
        name: 'Portfolio',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(service.findOne('p1', 'user-1')).rejects.toThrow(ForbiddenException);
    });

    it('should return portfolio when user owns it', async () => {
      const portfolio = {
        id: 'p1',
        userId: 'user-1',
        name: 'My Portfolio',
        assets: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.portfolio.findUnique.mockResolvedValue(portfolio);

      const result = await service.findOne('p1', 'user-1');
      expect(result).toEqual(portfolio);
    });
  });

  describe('addAsset', () => {
    it('should add asset with USD default and optional description', async () => {
      mockPrisma.portfolio.findUnique.mockResolvedValue({ id: 'p1', userId: 'user-1' });
      const asset = {
        id: 'a1',
        portfolioId: 'p1',
        type: 'STOCK',
        symbol: 'AAPL',
        amount: 10,
        currency: 'USD',
        description: 'Long-term hold',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.asset.create.mockResolvedValue(asset);

      const result = await service.addAsset('p1', 'user-1', {
        type: 'STOCK',
        symbol: 'AAPL',
        amount: 10,
        description: 'Long-term hold',
      });

      expect(result).toEqual(asset);
      expect(mockPrisma.asset.create).toHaveBeenCalledWith({
        data: {
          portfolioId: 'p1',
          type: 'STOCK',
          symbol: 'AAPL',
          amount: 10,
          currency: 'USD',
          description: 'Long-term hold',
        },
      });
    });
  });
});
