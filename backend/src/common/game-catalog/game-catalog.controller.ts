import { Controller, Get } from '@nestjs/common';

import type { GameDescriptor } from './game-catalog';
import { GAME_CATALOG } from './game-catalog';

@Controller('games')
export class GameCatalogController {
  @Get()
  findAll(): GameDescriptor[] {
    return GAME_CATALOG;
  }
}
