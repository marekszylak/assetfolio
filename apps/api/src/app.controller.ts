import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './auth/decorators/public.decorator';
import { AppService } from './app.service';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Health check (liveness)' })
  healthCheck() {
    return this.appService.getHealthCheck();
  }

  @Public()
  @Get('health/live')
  @ApiOperation({ summary: 'Liveness probe – process is running' })
  liveness() {
    return this.appService.getHealthCheck();
  }

  @Public()
  @Get('health/ready')
  @ApiOperation({
    summary: 'Readiness probe – returns 503 when the database is unreachable',
  })
  async readiness() {
    const report = await this.appService.getReadiness();
    if (report.status !== 'ok') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
