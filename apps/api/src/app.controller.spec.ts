import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { RedisService } from './redis/redis.service';

describe('AppController', () => {
  let appController: AppController;
  const prisma = { $queryRaw: jest.fn() };
  const redis = { isConnected: true };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    redis.isConnected = true;

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
        { provide: RedisService, useValue: redis },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('healthCheck / liveness', () => {
    it('should return status ok', () => {
      const result = appController.healthCheck();
      expect(result).toHaveProperty('status', 'ok');
      expect(result).toHaveProperty('timestamp');
      expect(appController.liveness()).toHaveProperty('status', 'ok');
    });
  });

  describe('readiness', () => {
    it('reports ok when the database responds', async () => {
      await expect(appController.readiness()).resolves.toMatchObject({
        status: 'ok',
        checks: { database: 'up', cache: 'up' },
      });
    });

    it('stays ready when only the cache is down (graceful degradation)', async () => {
      redis.isConnected = false;
      await expect(appController.readiness()).resolves.toMatchObject({
        status: 'ok',
        checks: { database: 'up', cache: 'down' },
      });
    });

    it('returns 503 when the database is unreachable', async () => {
      prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));
      await expect(appController.readiness()).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });
  });
});
