import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { LOCAL_AUTH_TOKEN, LOCAL_DEMO_USER } from '../src/auth/auth-mode';
import { PrismaService } from '../src/prisma/prisma.service';
import { RedisService } from '../src/redis/redis.service';

/** AUTH_MODE=local: the API runs without any Cognito configuration. */
describe('Local auth mode (e2e)', () => {
  let app: INestApplication<App>;
  const demoUser = { id: 'db-user-1', ...LOCAL_DEMO_USER };
  const prisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    user: { upsert: jest.fn().mockResolvedValue(demoUser) },
    portfolio: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const saved = { ...process.env };

  beforeAll(async () => {
    process.env.AUTH_MODE = 'local';
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
    // Prove Cognito settings are not required
    delete process.env.AWS_COGNITO_REGION;
    delete process.env.AWS_COGNITO_USER_POOL_ID;
    delete process.env.AWS_COGNITO_CLIENT_ID;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(RedisService)
      .useValue({ isConnected: false, onModuleInit: jest.fn() })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    process.env = saved;
  });

  it('still rejects requests without the local token', () =>
    request(app.getHttpServer()).get('/portfolios').expect(401));

  it('authenticates the demo user with the local token', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${LOCAL_AUTH_TOKEN}`)
      .expect(200);

    expect(res.body).toEqual({
      sub: LOCAL_DEMO_USER.sub,
      email: LOCAL_DEMO_USER.email,
      userId: 'db-user-1',
    });
  });

  it('scopes data to the demo user', async () => {
    await request(app.getHttpServer())
      .get('/portfolios')
      .set('Authorization', `Bearer ${LOCAL_AUTH_TOKEN}`)
      .expect(200);
    expect(prisma.portfolio.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'db-user-1' } }),
    );
  });
});
