import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { BlackjackModule } from './blackjack/blackjack.module';
import { DatabaseModule } from './common/database/database.module';
import { GameCatalogModule } from './common/game-catalog/game-catalog.module';
import { HealthModule } from './common/health/health.module';
import { DoudizhuModule } from './doudizhu/doudizhu.module';
import { GameRecordModule } from './game-record/game-record.module';
import { RunningFastModule } from './running-fast/running-fast.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    DatabaseModule.forRoot(),
    HealthModule,
    GameCatalogModule,
    BlackjackModule,
    RunningFastModule,
    DoudizhuModule,
    GameRecordModule,
  ],
})
export class AppModule {}
