import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma';

/** Drop sslmode etc. from URL so node-pg + ssl.rejectUnauthorized=false is not overridden (verify-full + RDS CA). */
function connectionStringWithoutSslQueryParams(urlString: string): string {
  try {
    const u = new URL(urlString);
    for (const key of [
      'sslmode',
      'ssl',
      'sslcert',
      'sslkey',
      'sslrootcert',
      'sslaccept',
      'uselibpqcompat',
    ]) {
      u.searchParams.delete(key);
    }
    return u.toString();
  } catch {
    return urlString;
  }
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL');
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    const isAwsRds = /\.rds\.amazonaws\.com\b/i.test(connectionString);
    const pool = new Pool(
      isAwsRds
        ? {
            connectionString:
              connectionStringWithoutSslQueryParams(connectionString),
            ssl: { rejectUnauthorized: false },
          }
        : { connectionString },
    );
    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
