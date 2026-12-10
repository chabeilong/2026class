import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import type { DoudizhuSnapshot } from '../common/contracts/doudizhu';
import type { GameRulesPayload } from '../common/contracts/game-rules';
import { DoudizhuService } from './doudizhu.service';
import { BidDto } from './dto/bid.dto';
import { PlayCardsDto } from './dto/play-cards.dto';

@Controller('doudizhu')
export class DoudizhuController {
  constructor(private readonly doudizhuService: DoudizhuService) {}

  @Get('rules')
  getRules(): GameRulesPayload {
    return this.doudizhuService.getRules();
  }

  @Post('games')
  start(): DoudizhuSnapshot {
    return this.doudizhuService.start();
  }

  @Get('games/:id')
  get(@Param('id') id: string): DoudizhuSnapshot {
    return this.doudizhuService.get(id);
  }

  @Post('games/:id/bid')
  bid(@Param('id') id: string, @Body() body: BidDto): Promise<DoudizhuSnapshot> {
    return this.doudizhuService.bid(id, body.score);
  }

  @Post('games/:id/play')
  play(@Param('id') id: string, @Body() body: PlayCardsDto): Promise<DoudizhuSnapshot> {
    return this.doudizhuService.play(id, body.cardIds);
  }

  @Post('games/:id/pass')
  pass(@Param('id') id: string): Promise<DoudizhuSnapshot> {
    return this.doudizhuService.pass(id);
  }
}
