import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

const mockClient = {
  connect: jest.fn(),
  quit: jest.fn(),
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  on: jest.fn(),
  status: 'ready',
};

jest.mock('ioredis', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => mockClient),
  };
});

describe('RedisService', () => {
  let service: RedisService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockClient.status = 'ready';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RedisService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, def?: unknown): unknown => {
              if (key === 'REDIS_HOST') return 'localhost';
              if (key === 'REDIS_PORT') return 6379;
              return def;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<RedisService>(RedisService);
  });

  describe('onModuleInit', () => {
    it('should connect to Redis', async () => {
      await service.onModuleInit();
      expect(mockClient.connect).toHaveBeenCalled();
    });

    it('should not throw when connection fails', async () => {
      mockClient.connect.mockRejectedValueOnce(new Error('Connection refused'));
      await expect(service.onModuleInit()).resolves.not.toThrow();
    });
  });

  describe('onModuleDestroy', () => {
    it('should quit the client', async () => {
      await service.onModuleDestroy();
      expect(mockClient.quit).toHaveBeenCalled();
    });
  });

  describe('isConnected', () => {
    it('should return true when status is ready', () => {
      expect(service.isConnected).toBe(true);
    });

    it('should return false when status is not ready', () => {
      mockClient.status = 'connecting';
      expect(service.isConnected).toBe(false);
    });
  });

  describe('get', () => {
    it('should return parsed JSON on hit', async () => {
      mockClient.get.mockResolvedValue(JSON.stringify({ foo: 'bar' }));
      const result = await service.get('key');
      expect(result).toEqual({ foo: 'bar' });
      expect(mockClient.get).toHaveBeenCalledWith('key');
    });

    it('should return null on miss', async () => {
      mockClient.get.mockResolvedValue(null);
      const result = await service.get('missing');
      expect(result).toBeNull();
    });

    it('should return null when not connected', async () => {
      mockClient.status = 'connecting';
      const result = await service.get('key');
      expect(result).toBeNull();
      expect(mockClient.get).not.toHaveBeenCalled();
    });

    it('should return null on parse error', async () => {
      mockClient.get.mockResolvedValue('invalid-json{{{');
      const result = await service.get('key');
      expect(result).toBeNull();
    });
  });

  describe('set', () => {
    it('should serialize and store with TTL', async () => {
      await service.set('key', { value: 123 }, 300);
      expect(mockClient.set).toHaveBeenCalledWith(
        'key',
        JSON.stringify({ value: 123 }),
        'EX',
        300,
      );
    });

    it('should not call Redis when not connected', async () => {
      mockClient.status = 'end';
      await service.set('key', 'data', 60);
      expect(mockClient.set).not.toHaveBeenCalled();
    });

    it('should not throw on set error', async () => {
      mockClient.set.mockRejectedValueOnce(new Error('write error'));
      await expect(service.set('key', 'data', 60)).resolves.not.toThrow();
    });
  });

  describe('del', () => {
    it('should delete the key', async () => {
      await service.del('key');
      expect(mockClient.del).toHaveBeenCalledWith('key');
    });

    it('should not call Redis when not connected', async () => {
      mockClient.status = 'end';
      await service.del('key');
      expect(mockClient.del).not.toHaveBeenCalled();
    });
  });
});
