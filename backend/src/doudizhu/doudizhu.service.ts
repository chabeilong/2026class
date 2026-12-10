import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { DoudizhuSnapshot } from '../common/contracts/doudizhu';
import { JOKER_RANKS } from '../common/contracts/doudizhu';
import type { GameRulesPayload } from '../common/contracts/game-rules';
import { createGameRulesPayload } from '../common/game-catalog/game-rules';
import { GameRecordService } from '../game-record/game-record.service';
import type { ActionResult, DoudizhuState } from './engine';
import { bid, passTurn, playCards, runComputerTurns, startGame, toSnapshot } from './engine';

const FINISHED_GAME_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class DoudizhuService {
  private readonly games = new Map<string, DoudizhuState>();

  constructor(private readonly records: GameRecordService) {}

  getRules(): GameRulesPayload {
    return createGameRulesPayload(
      {
        gameId: 'doudizhu',
        name: '斗地主',
        summary: '1 名真人玩家与 2 名电脑玩家的三人叫分对战，地主先出，先出完手牌的一方获胜。',
        rules: [
          '使用 54 张牌（含大小王），每人发 17 张，剩余 3 张为底牌。',
          '叫分从随机一位玩家开始，每人一次机会，叫分必须高于当前最高分；叫到 3 分或三人叫完即确定地主。',
          '地主获得 3 张底牌并先出；地主出完手牌地主胜，任一农民出完则农民方胜。',
          '支持单张、对子、三张、三带一、三带二、顺子、连对、飞机（含带单/带对）、炸弹与王炸。',
          '顺子、连对和飞机不能包含 2 与大小王；炸弹可压普通牌型，王炸最大。',
          '出牌必须压过上家同类型同长度的牌；连续两家过牌后，最后出牌者重新自由出牌。',
          '三家都不叫时，本机玩家以 1 分成为地主继续本局。',
          '对局结束后自动保存本机玩家战绩。',
        ],
        status: 'playable',
      },
      { jokers: JOKER_RANKS },
    );
  }

  start(): DoudizhuSnapshot {
    this.pruneFinishedGames();
    const state = startGame(randomUUID());
    runComputerTurns(state);
    this.games.set(state.id, state);
    return toSnapshot(state);
  }

  get(id: string): DoudizhuSnapshot {
    return toSnapshot(this.requireGame(id));
  }

  async bid(id: string, score: number): Promise<DoudizhuSnapshot> {
    const state = this.requireActiveGame(id, 'bidding');
    this.assertSuccess(bid(state, 0, score));
    runComputerTurns(state);
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  async play(id: string, cardIds: readonly string[]): Promise<DoudizhuSnapshot> {
    const state = this.requireActiveGame(id, 'playing');
    this.assertSuccess(playCards(state, 0, cardIds));
    runComputerTurns(state);
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  async pass(id: string): Promise<DoudizhuSnapshot> {
    const state = this.requireActiveGame(id, 'playing');
    this.assertSuccess(passTurn(state, 0));
    runComputerTurns(state);
    await this.persistIfFinished(state);
    return toSnapshot(state);
  }

  private requireGame(id: string): DoudizhuState {
    const state = this.games.get(id);
    if (!state) throw new NotFoundException('对局不存在或已过期');
    return state;
  }

  private requireActiveGame(id: string, phase: 'bidding' | 'playing'): DoudizhuState {
    const state = this.requireGame(id);
    if (state.phase === 'finished') throw new ConflictException('当前对局已结束，不能继续操作');
    if (state.phase !== phase) {
      throw new ConflictException(phase === 'bidding' ? '当前不在叫分阶段' : '当前不在出牌阶段');
    }
    if (state.currentSeat !== 0) throw new ConflictException('当前不是本机玩家的回合');
    return state;
  }

  private assertSuccess(result: ActionResult): void {
    if (result.ok) return;
    if (
      result.code === 'FINISHED' ||
      result.code === 'NOT_YOUR_TURN' ||
      result.code === 'WRONG_PHASE'
    ) {
      throw new ConflictException(result.reason);
    }
    throw new BadRequestException(result.reason);
  }

  private async persistIfFinished(state: DoudizhuState): Promise<void> {
    if (state.winnerSeat === null || state.recorded) return;
    state.recorded = true;

    const snapshot = toSnapshot(state);
    await this.records.recordResult({
      gameId: 'doudizhu',
      result: snapshot.result ?? 'draw',
      detail: {
        winnerSeat: state.winnerSeat,
        landlordSeat: state.landlordSeat,
        bottomCards: state.bottomCards.map((card) => card.id),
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
