import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { isDatabaseConfigured } from '../common/database/database.module';
import { GameRecordEntity, PlayerEntity } from '../common/database/entities';
import { GameRecordController } from './game-record.controller';
import { GameRecordService } from './game-record.service';

@Module({
  imports: isDatabaseConfigured()
    ? [TypeOrmModule.forFeature([GameRecordEntity, PlayerEntity])]
    : [],
  controllers: [GameRecordController],
  providers: [GameRecordService],
  exports: [GameRecordService],
})
export class GameRecordModule {}
