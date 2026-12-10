import { CARD_RANKS, CARD_SUITS } from '../contracts/card';
import type { GameRulesPayload, RulesDisplayOrder } from '../contracts/game-rules';

export type { GameRulesPayload, RulesDisplayOrder } from '../contracts/game-rules';

/** 统一补齐展示排序，避免每个游戏各自复制牌序常量。 */
export function createGameRulesPayload(
  input: Omit<GameRulesPayload, 'displayOrder'>,
  extraDisplayOrder: Partial<RulesDisplayOrder> = {},
): GameRulesPayload {
  return {
    ...input,
    displayOrder: { ranks: CARD_RANKS, suits: CARD_SUITS, ...extraDisplayOrder },
  };
}
