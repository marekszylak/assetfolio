import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { RedisService } from '../src/redis/redis.service';

/**
 * HTTP-level tests of the real Nest application (guards, pipes, helmet, CORS, routing)
 * with infrastructure (PostgreSQL, Redis) replaced by in-memory doubles, so the suite
 * runs in CI without containers.
 */
describe('Assetfolio API (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    $queryRaw: jest.fn().mockResolvedValue([1]),
    portfolio: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const redis = {
    isConnected: false,
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn(),
    del: jest.fn(),
    onModuleInit: jest.fn(),
    onModuleDestroy: jest.fn(),
  };

  beforeAll(async () => {
    // Independent of a developer's local .env (which may use AUTH_MODE=local)
    process.env.AUTH_MODE = 'cognito';
    process.env.AWS_COGNITO_REGION ??= 'eu-central-1';
    process.env.AWS_COGNITO_USER_POOL_ID ??= 'eu-central-1_TEST';
    process.env.AWS_COGNITO_CLIENT_ID ??= 'test-client-id';
    process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
    process.env.CORS_ORIGIN = 'http://localhost:3000';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(RedisService)
      .useValue(redis)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('health', () => {
    it('GET / is public and reports liveness', () =>
      request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect((res) =>
          expect((res.body as { status: string }).status).toBe('ok'),
        ));

    it('GET /health/ready reports dependencies', () =>
      request(app.getHttpServer())
        .get('/health/ready')
        .expect(200)
        .expect((res) =>
          expect((res.body as { checks: unknown }).checks).toEqual({
            database: 'up',
            cache: 'down',
          }),
        ));

    it('GET /health/ready returns 503 when the database is down', async () => {
      prisma.$queryRaw.mockRejectedValueOnce(new Error('ECONNREFUSED'));
      await request(app.getHttpServer()).get('/health/ready').expect(503);
    });
  });

  describe('authentication', () => {
    it.each([
      ['GET', '/portfolios'],
      ['POST', '/portfolios'],
      ['GET', '/auth/me'],
      ['DELETE', '/auth/account'],
      ['POST', '/pricing/quotes'],
    ])('%s %s requires a bearer token', async (method, path) => {
      await request(app.getHttpServer())
        [method.toLowerCase() as 'get'](path)
        .expect(401);
      expect(prisma.portfolio.findMany).not.toHaveBeenCalled();
    });

    it('rejects a malformed token', () =>
      request(app.getHttpServer())
        .get('/portfolios')
        .set('Authorization', 'Bearer not-a-jwt')
        .expect(401));
  });

  describe('HTTP hardening', () => {
    it('sets security headers (helmet)', () =>
      request(app.getHttpServer())
        .get('/')
        .expect('x-content-type-options', 'nosniff')
        .expect('x-frame-options', 'SAMEORIGIN')
        .expect((res) => expect(res.headers['x-powered-by']).toBeUndefined()));

    it('allows CORS only for the configured origin', async () => {
      const allowed = await request(app.getHttpServer())
        .options('/portfolios')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'GET');
      expect(allowed.headers['access-control-allow-origin']).toBe(
        'http://localhost:3000',
      );

      const denied = await request(app.getHttpServer())
        .options('/portfolios')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'GET');
      expect(denied.headers['access-control-allow-origin']).not.toBe(
        'https://evil.example',
      );
    });

    it('returns 404 for unknown routes', () =>
      request(app.getHttpServer()).get('/does-not-exist').expect(404));
  });
});
