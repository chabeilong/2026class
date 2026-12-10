import { Controller, Get } from '@nestjs/common';

import type { HealthPayload } from './health.service';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): Promise<HealthPayload> {
    return this.healthService.check();
  }
}
