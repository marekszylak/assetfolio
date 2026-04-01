import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

type SyncUserUpsertArgs = {
  where: { cognitoSub: string };
  create: { cognitoSub: string; email: string };
  update: { email: string; updatedAt: Date };
};

const mockUpsert = jest.fn() as jest.MockedFunction<
  (args: SyncUserUpsertArgs) => Promise<{
    id: string;
    email: string;
    cognitoSub: string;
    createdAt: Date;
    updatedAt: Date;
  }>
>;

const mockPrisma = {
  user: {
    upsert: mockUpsert,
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
      mockUpsert.mockResolvedValue(user);

      const result = await service.syncUser(
        'cognito-sub-123',
        'test@example.com',
      );

      expect(result).toEqual(user);
      expect(mockUpsert).toHaveBeenCalledTimes(1);
      const arg = mockUpsert.mock.calls[0]?.[0];
      expect(arg).toBeDefined();
      expect(arg?.where).toEqual({ cognitoSub: 'cognito-sub-123' });
      expect(arg?.create).toEqual({
        cognitoSub: 'cognito-sub-123',
        email: 'test@example.com',
      });
      expect(arg?.update.email).toBe('test@example.com');
      expect(arg?.update.updatedAt).toBeInstanceOf(Date);
    });
  });
});
