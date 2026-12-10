// 玩法页面注册表：把「大厅目录的 id」映射到对应页面组件。
// 用 Record<GameId, ...> 而不是可选字段，新增 GameId 时会在这里编译报错，
// 避免出现「大厅里能看到入口、点进去空白」的情况。
import type { ComponentType } from 'react';

import type { GameId } from '../api/types';
import { BlackjackPage } from './blackjack/BlackjackPage';
import { DoudizhuPage } from './doudizhu/DoudizhuPage';
import { RunningFastPage } from './running-fast/RunningFastPage';

export interface GamePageProps {
  onBack: () => void;
}

export const GAME_PAGES: Record<GameId, ComponentType<GamePageProps>> = {
  blackjack: BlackjackPage,
  'running-fast': RunningFastPage,
  doudizhu: DoudizhuPage,
};
