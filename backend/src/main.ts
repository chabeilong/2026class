import { Logger } from '@nestjs/common';

import { createApp } from './app-factory';
import { resolveAppRuntimeOptions } from './common/config/app-options';

async function bootstrap(): Promise<void> {
  const app = await createApp();
  const { port } = resolveAppRuntimeOptions();

  await app.listen(port);
  Logger.log(`API 已就绪: http://localhost:${port}/api`, 'Bootstrap');
}

void bootstrap();
