import { GameRecordEntity } from './game-record.entity';
import { PlayerEntity } from './player.entity';

export type { GameResult } from '../../contracts/game-record';
export { GAME_RESULTS } from '../../contracts/game-record';
export { GameRecordEntity } from './game-record.entity';
export { PlayerEntity } from './player.entity';

/**
 * 全部实体集中登记。
 *
 * DatabaseModule 与迁移用的 DataSource 共用这一份列表，避免两处漂移；
 * autoLoadEntities 只收集被 forFeature() 注册过的实体，不显式登记则运行时不可见。
 */
export const DATABASE_ENTITIES = [PlayerEntity, GameRecordEntity];
