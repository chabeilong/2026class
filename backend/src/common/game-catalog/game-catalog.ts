import type { GameDescriptor } from '../contracts/game-catalog';

export type { GameDescriptor, GameId, GameStatus } from '../contracts/game-catalog';

/** 游戏大厅目录。新增玩法时在此登记，并同时建立对应的 NestJS 模块。 */
export const GAME_CATALOG: GameDescriptor[] = [
  {
    id: 'blackjack',
    name: '21 点',
    subtitle: 'Blackjack',
    description: '单人对抗电脑庄家，点数尽量接近 21 点而不爆牌。',
    players: '1 人对电脑庄家',
    status: 'available',
  },
  {
    id: 'running-fast',
    name: '跑得快',
    subtitle: 'Running Fast',
    description: '三人回合制出牌，先出完手牌者获胜。',
    players: '1 人 + 2 名电脑玩家',
    status: 'available',
  },
  {
    id: 'doudizhu',
    name: '斗地主',
    subtitle: 'Dou Dizhu',
    description: '三人叫分抢地主，地主与两名农民对战，先出完手牌的一方获胜。',
    players: '1 人 + 2 名电脑玩家',
    status: 'available',
  },
];
