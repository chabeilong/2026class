import { Controller, Get, Param, Post } from '@nestjs/common';

import type { BlackjackSnapshot } from '../common/contracts/blackjack';
import type { GameRulesPayload } from '../common/contracts/game-rules';
import { BlackjackService } from './blackjack.service';

@Controller('blackjack')
export class BlackjackController {
  constructor(private readonly blackjackService: BlackjackService) {}

  @Get('rules')
  getRules(): GameRulesPayload {
    return this.blackjackService.getRules();
  }

  @Post('games')
  start(): BlackjackSnapshot {
    return this.blackjackService.start();
  }

  @Get('games/:id')
  get(@Param('id') id: string): BlackjackSnapshot {
    return this.blackjackService.get(id);
  }

  @Post('games/:id/bonus-draw')
  bonusDraw(@Param('id') id: string): Promise<BlackjackSnapshot> {
    return this.blackjackService.bonusDraw(id);
  }

  @Post('games/:id/draw')
  nextRound(@Param('id') id: string): Promise<BlackjackSnapshot> {
    return this.blackjackService.nextRound(id);
  }

  @Post('games/:id/redraw')
  redraw(@Param('id') id: string): Promise<BlackjackSnapshot> {
    return this.blackjackService.redraw(id);
  }
}
