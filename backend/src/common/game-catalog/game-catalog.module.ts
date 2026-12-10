import { Module } from '@nestjs/common';

import { GameCatalogController } from './game-catalog.controller';

@Module({
  controllers: [GameCatalogController],
})
export class GameCatalogModule {}
