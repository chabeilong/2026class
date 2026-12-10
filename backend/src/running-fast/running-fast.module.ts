import { Module } from '@nestjs/common';

import { GameRecordModule } from '../game-record/game-record.module';
import { RunningFastController } from './running-fast.controller';
import { RunningFastService } from './running-fast.service';

@Module({
  imports: [GameRecordModule],
  controllers: [RunningFastController],
  providers: [RunningFastService],
})
export class RunningFastModule {}
