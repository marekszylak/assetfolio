import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { RedisService } from './redis/redis.service';

export type DependencyStatus = 'up' | 'down';

export interface ReadinessReport {
  status: 'ok' | 'error';
  timestamp: string;
  checks: {
    database: DependencyStatus;
    /** Redis is a cache – the API degrades gracefully without it, so it never fails readiness. */
    cache: DependencyStatus;
  };
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Liveness: the process is up and serving HTTP. */
  getHealthCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  /** Readiness: the API can serve real traffic (database reachable). */
  async getReadiness(): Promise<ReadinessReport> {
    const database = await this.checkDatabase();
    const cache: DependencyStatus = this.redis.isConnected ? 'up' : 'down';

    return {
      status: database === 'up' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      checks: { database, cache },
    };
  }

  private async checkDatabase(): Promise<DependencyStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'up';
    } catch (err) {
      this.logger.warn(
        `Database health check failed: ${(err as Error).message}`,
      );
      return 'down';
    }
  }
}
