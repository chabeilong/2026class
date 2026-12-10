import { Module } from '@nestjs/common';

import { GameRecordModule } from '../game-record/game-record.module';
import { BlackjackController } from './blackjack.controller';
import { BlackjackService } from './blackjack.service';

@Module({
  imports: [GameRecordModule],
  controllers: [BlackjackController],
  providers: [BlackjackService],
})
export class BlackjackModule {}
