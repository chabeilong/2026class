import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { GameRulesPayload } from '../common/contracts/game-rules';
import type { RunningFastSnapshot } from '../common/contracts/running-fast';
import { createGameRulesPayload } from '../common/game-catalog/game-rules';
import { GameRecordService } from '../game-record/game-record.service';
import type { ActionResult, RunningFastState } from './engine';
import { passTurn, playCards, runComputerTurns, startGame, toSnapshot } from './engine';

const FINISHED_GAME_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class RunningFastService {
  private readonly games = new Map<string, RunningFastState>();

  constructor(private readonly records: GameRecordService) {}

  getRules(): GameRulesPayload {
    return createGameRulesPayload({
      gameId: 'running-fast',
      name: '跑得快',
      summary: '1 名真人玩家与 2 名电脑玩家的三人回合制出牌游戏。',
      rules: [
        '三人各发 16 张牌，持方块 3 的玩家先出。',
        '支持单张、对子、三张、三带一、顺子、连对与炸弹，详细定义见 docs/running-fast-rules.md。',
        '出牌必须大于上家同类型同长度的牌，炸弹可压任何非炸弹。',
        '无法出牌时过牌；连续两家过牌后，最后出牌者重新自由出牌。',
        '率先出完手牌者获胜，电脑玩家会自动选择能压过上家的最小牌型。',
      ],
      status: 'playable',
    });
  }

  start(): RunningFastSnapshot {
    this.pruneFinishedGames();
    const state = startGame(randomUUID());
    runComputerTurns(state);
    this.games.set(state.id, state);
    return toSnapshot(state);
  }

  get(id: string): RunningFastSnapshot {
    return toSnapshot(this.requireGame(id));
  }

  async play(id: string, cardIds: readonly string[]): Promise<RunningFastSnapshot> {
    const state = this.requireActiveGame(id);
    this.assertSuccess(playCards(state, 0, cardIds));
    runComputerTurns(state);
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  async pass(id: string): Promise<RunningFastSnapshot> {
    const state = this.requireActiveGame(id);
    this.assertSuccess(passTurn(state, 0));
    runComputerTurns(state);
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  private requireGame(id: string): RunningFastState {
    const state = this.games.get(id);
    if (!state) throw new NotFoundException('对局不存在或已过期');
    return state;
  }

  private requireActiveGame(id: string): RunningFastState {
    const state = this.requireGame(id);
    if (state.phase !== 'playing') throw new ConflictException('当前对局已结束，不能继续操作');
    if (state.currentSeat !== 0) throw new ConflictException('当前不是本机玩家的回合');
    return state;
  }

  private assertSuccess(result: ActionResult): void {
    if (result.ok) return;
    if (result.code === 'FINISHED' || result.code === 'NOT_YOUR_TURN') {
      throw new ConflictException(result.reason);
    }
    throw new BadRequestException(result.reason);
  }

  private async persistIfFinished(state: RunningFastState): Promise<void> {
    if (state.winnerSeat === null || state.recorded) return;
    state.recorded = true;

    await this.records.recordResult({
      gameId: 'running-fast',
      result: state.winnerSeat === 0 ? 'win' : 'lose',
      detail: {
        winnerSeat: state.winnerSeat,
        remainingCards: state.players.map((player) => ({
          seat: player.seat,
          count: player.hand.length,
        })),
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
