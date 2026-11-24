import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma';
import { buildPoolConfig } from './pool-config';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL');
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    const poolConfig = buildPoolConfig(connectionString, {
      caPath: config.get<string>('DB_SSL_CA_PATH'),
      rejectUnauthorized: config.get<string>('DB_SSL_REJECT_UNAUTHORIZED'),
    });
    const adapter = new PrismaPg(new Pool(poolConfig));
    super({ adapter });

    if (
      typeof poolConfig.ssl === 'object' &&
      poolConfig.ssl.rejectUnauthorized === false
    ) {
      this.logger.warn(
        'Database TLS certificate verification is DISABLED (DB_SSL_REJECT_UNAUTHORIZED=false)',
      );
    }
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
