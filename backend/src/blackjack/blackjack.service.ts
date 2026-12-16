import { randomUUID } from 'node:crypto';

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import type { BlackjackSnapshot } from '../common/contracts/blackjack';
import type { GameRulesPayload } from '../common/contracts/game-rules';
import { createGameRulesPayload } from '../common/game-catalog/game-rules';
import { GameRecordService } from '../game-record/game-record.service';
import type { BlackjackGameState } from './game';
import {
  BlackjackRuleError,
  bonusDraw as bonusDrawGame,
  createGame,
  nextRound as nextRoundGame,
  redraw as redrawGame,
  toSnapshot,
} from './game';

const FINISHED_GAME_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class BlackjackService {
  private readonly games = new Map<string, BlackjackGameState>();

  constructor(private readonly records: GameRecordService) {}

  getRules(): GameRulesPayload {
    return createGameRulesPayload({
      gameId: 'blackjack',
      name: '21 点',
      summary: '单人玩家对阵电脑庄家，多回合抽牌，越接近 21 点越有利。',
      rules: [
        '使用标准 52 张扑克牌，每局重新洗牌。',
        '开局双方各发 1 张牌；第一回合玩家可以选择额外加抽 1 张，整局仅一次。',
        '从第二回合起，每回合玩家和庄家各抽 1 张，不能跳过抽牌。',
        '任意一方超过 21 点即爆牌，爆牌方失败；双方同时爆牌为平局。',
        '无人爆牌时，牌堆不足或对局结束时，点数更接近 21 点的一方获胜；点数相同为平局。',
        '每局可以弃牌重抽一次：弃掉当前手牌，并重新抽 1 张。',
        '对局结束后自动保存本机玩家战绩。',
      ],
      status: 'playable',
    });
  }

  start(): BlackjackSnapshot {
    this.pruneFinishedGames();
    const state = createGame(randomUUID());
    this.games.set(state.id, state);
    return toSnapshot(state);
  }

  get(id: string): BlackjackSnapshot {
    return toSnapshot(this.requireGame(id));
  }

  async bonusDraw(id: string): Promise<BlackjackSnapshot> {
    const state = this.requireActiveGame(id);
    this.runRuleAction(() => bonusDrawGame(state));
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  async nextRound(id: string): Promise<BlackjackSnapshot> {
    const state = this.requireActiveGame(id);
    this.runRuleAction(() => nextRoundGame(state));
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  async redraw(id: string): Promise<BlackjackSnapshot> {
    const state = this.requireActiveGame(id);
    this.runRuleAction(() => redrawGame(state));
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  /**
   * 规则违例是客户端错误，必须保持 4xx。
   * 引擎抛出的裸 Error 会被 Nest 兜成 500，前端就无法区分「操作非法」与「服务故障」。
   */
  private runRuleAction(action: () => void): void {
    try {
      action();
    } catch (error) {
      if (error instanceof BlackjackRuleError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  private requireGame(id: string): BlackjackGameState {
    const state = this.games.get(id);
    if (!state) throw new NotFoundException('对局不存在或已过期');
    return state;
  }

  private requireActiveGame(id: string): BlackjackGameState {
    const state = this.requireGame(id);
    if (state.phase !== 'playing') {
      throw new ConflictException('当前对局已结束，不能继续操作');
    }
    return state;
  }

  private async persistIfFinished(state: BlackjackGameState): Promise<void> {
    if (state.outcome === null || state.recorded) return;
    state.recorded = true;

    const snapshot = toSnapshot(state);
    await this.records.recordResult({
      gameId: 'blackjack',
      result: state.outcome,
      detail: {
        rounds: state.round,
        playerTotal: snapshot.playerTotal,
        dealerTotal: snapshot.dealerTotal,
        playerCards: snapshot.playerCards.map((card) => card.id),
        dealerCards: snapshot.dealerCards.map((card) => card.id),
      },
      durationMs:
        state.finishedAt === null ? null : Math.max(0, state.finishedAt - state.createdAt),
    });
  }

  private pruneFinishedGames(): void {
    const cutoff = Date.now() - FINISHED_GAME_TTL_MS;
    for (const [id, state] of this.games) {
      if (state.finishedAt !== null && state.finishedAt < cutoff) {
        this.games.delete(id);
      }
    }
  }
}
