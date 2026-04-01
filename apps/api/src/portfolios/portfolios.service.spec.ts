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
      const created = {
        id: 'p1',
        name: dto.name,
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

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

      await expect(service.findOne('p1', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when portfolio belongs to another user', async () => {
      mockPrisma.portfolio.findUnique.mockResolvedValue({
        id: 'p1',
        userId: 'other-user',
        name: 'Portfolio',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(service.findOne('p1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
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

  describe('update', () => {
    it('should update a portfolio', async () => {
      const portfolio = {
        id: 'p1',
        userId: 'user-1',
        name: 'Old',
        assets: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updated = { ...portfolio, name: 'New Name' };

      mockPrisma.portfolio.findUnique.mockResolvedValue(portfolio);
      mockPrisma.portfolio.update.mockResolvedValue(updated);

      const result = await service.update('p1', 'user-1', { name: 'New Name' });
      expect(result.name).toBe('New Name');
      expect(mockPrisma.portfolio.update).toHaveBeenCalledWith({
        where: { id: 'p1' },
        data: { name: 'New Name' },
      });
    });
  });

  describe('remove', () => {
    it('should delete a portfolio', async () => {
      const portfolio = {
        id: 'p1',
        userId: 'user-1',
        name: 'Portfolio',
        assets: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.portfolio.findUnique.mockResolvedValue(portfolio);
      mockPrisma.portfolio.delete.mockResolvedValue(portfolio);

      const result = await service.remove('p1', 'user-1');
      expect(result).toEqual(portfolio);
      expect(mockPrisma.portfolio.delete).toHaveBeenCalledWith({
        where: { id: 'p1' },
      });
    });

    it('should throw NotFoundException when portfolio does not exist', async () => {
      mockPrisma.portfolio.findUnique.mockResolvedValue(null);
      await expect(service.remove('p1', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
