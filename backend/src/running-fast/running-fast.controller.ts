import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import type { GameRulesPayload } from '../common/contracts/game-rules';
import type { RunningFastSnapshot } from '../common/contracts/running-fast';
import { PlayCardsDto } from './dto/play-cards.dto';
import { RunningFastService } from './running-fast.service';

@Controller('running-fast')
export class RunningFastController {
  constructor(private readonly runningFastService: RunningFastService) {}

  @Get('rules')
  getRules(): GameRulesPayload {
    return this.runningFastService.getRules();
  }

  @Post('games')
  start(): RunningFastSnapshot {
    return this.runningFastService.start();
  }

  @Get('games/:id')
  get(@Param('id') id: string): RunningFastSnapshot {
    return this.runningFastService.get(id);
  }

  @Post('games/:id/play')
  play(@Param('id') id: string, @Body() body: PlayCardsDto): Promise<RunningFastSnapshot> {
    return this.runningFastService.play(id, body.cardIds);
  }

  @Post('games/:id/pass')
  pass(@Param('id') id: string): Promise<RunningFastSnapshot> {
    return this.runningFastService.pass(id);
  }
}
