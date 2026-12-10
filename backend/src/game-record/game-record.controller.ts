import { Controller, Get, Query } from '@nestjs/common';

import type { GameRecordListPayload, GameStatsPayload } from '../common/contracts';
import { GameRecordService } from './game-record.service';

@Controller('game-records')
export class GameRecordController {
  constructor(private readonly gameRecordService: GameRecordService) {}

  @Get()
  findRecent(@Query('limit') limit?: string): Promise<GameRecordListPayload> {
    const parsed = Number(limit);
    return this.gameRecordService.findRecent(Number.isFinite(parsed) && parsed > 0 ? parsed : 20);
  }

  @Get('stats')
  getStats(@Query('gameId') gameId?: string): Promise<GameStatsPayload> {
    return this.gameRecordService.getStats(gameId ?? 'blackjack');
  }
}
