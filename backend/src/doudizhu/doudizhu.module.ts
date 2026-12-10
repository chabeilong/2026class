import { Module } from '@nestjs/common';

import { GameRecordModule } from '../game-record/game-record.module';
import { DoudizhuController } from './doudizhu.controller';
import { DoudizhuService } from './doudizhu.service';

@Module({
  imports: [GameRecordModule],
  controllers: [DoudizhuController],
  providers: [DoudizhuService],
})
export class DoudizhuModule {}
