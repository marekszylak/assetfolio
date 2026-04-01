import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  user: {
    upsert: jest.fn(),
    findUnique: jest.fn(),
  },
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('syncUser', () => {
    it('should create user when not exists', async () => {
      const user = {
        id: 'u1',
        email: 'test@example.com',
        cognitoSub: 'cognito-sub-123',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.user.upsert.mockResolvedValue(user);

      const result = await service.syncUser(
        'cognito-sub-123',
        'test@example.com',
      );

      expect(result).toEqual(user);
      expect(mockPrisma.user.upsert).toHaveBeenCalledWith({
        where: { cognitoSub: 'cognito-sub-123' },
        create: { cognitoSub: 'cognito-sub-123', email: 'test@example.com' },
        update: { email: 'test@example.com', updatedAt: expect.any(Date) },
      });
    });
  });
});
