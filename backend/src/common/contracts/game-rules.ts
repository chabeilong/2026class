import type { CardRank, CardSuit } from './card';
import type { JokerRank } from './doudizhu';

export interface RulesDisplayOrder {
  readonly ranks: readonly CardRank[];
  readonly suits: readonly CardSuit[];
  /** 仅含大小王的玩法（斗地主）需要，其他游戏不返回该字段 */
  readonly jokers?: readonly JokerRank[];
}

export interface GameRulesPayload {
  gameId: string;
  name: string;
  summary: string;
  rules: string[];
  /** rules-only：仅规则说明；playable：已可对局 */
  status: 'rules-only' | 'playable';
  /** 仅供前端展示排序，不参与规则判定 */
  displayOrder: RulesDisplayOrder;
}
