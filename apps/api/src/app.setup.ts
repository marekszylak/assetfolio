import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

/**
 * Cross-cutting HTTP configuration shared by `main.ts` and the e2e test suite,
 * so tests exercise exactly the same security headers, CORS and validation rules.
 */
export function configureApp(app: INestApplication): INestApplication {
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  // Close Prisma / Redis connections cleanly on SIGTERM (docker stop, rolling deploys)
  app.enableShutdownHooks();
  return app;
}
