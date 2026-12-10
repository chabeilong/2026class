import { useEffect, useState } from 'react';
import {
  fetchGameRules,
  passRunningFast,
  playRunningFast,
  startRunningFast,
} from '../../api/client';
import type {
  Card,
  CardRank,
  CardSuit,
  GameRulesPayload,
  PatternType,
  RunningFastSnapshot,
} from '../../api/client';
import { CardBack, PlayingCard } from '../../components/cards/PlayingCard';
import { GameLayout } from '../../components/layout/GameLayout';
import { GameStatsPanel } from '../../components/stats/GameStatsPanel';
import { NeonButton } from '../../components/ui/NeonButton';
import { NeonPanel } from '../../components/ui/NeonPanel';
import { StatusChip } from '../../components/ui/StatusChip';

interface RunningFastPageProps {
  onBack: () => void;
}

const OPPONENTS = [
  { seat: 1, name: '电脑玩家 A', code: 'CPU-01' },
  { seat: 2, name: '电脑玩家 B', code: 'CPU-02' },
];

const PATTERN_LABEL: Record<PatternType, string> = {
  single: '单张',
  pair: '对子',
  triple: '三张',
  'triple-single': '三带一',
  straight: '顺子',
  'double-straight': '连对',
  bomb: '炸弹',
};

function sortHand(
  cards: readonly Card[],
  rankOrder: readonly CardRank[],
  suitOrder: readonly CardSuit[],
): Card[] {
  if (rankOrder.length === 0 || suitOrder.length === 0) return [...cards];
  return [...cards].sort((a, b) => {
    const rankDiff = rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank);
    if (rankDiff !== 0) return rankDiff;
    return suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit);
  });
}

export function RunningFastPage({ onBack }: RunningFastPageProps) {
  const [rules, setRules] = useState<GameRulesPayload | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<RunningFastSnapshot | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const payload = await fetchGameRules('running-fast');
        if (!cancelled) {
          setRules(payload);
          setRulesError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setRulesError(caught instanceof Error ? caught.message : '规则加载失败');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (action: () => Promise<RunningFastSnapshot>): Promise<boolean> => {
    setBusy(true);
    setActionError(null);
    try {
      const next = await action();
      setSnapshot(next);
      if (next.phase === 'finished') {
        setRefreshKey((key) => key + 1);
      }
      return true;
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : '操作失败');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const start = (): void => {
    setSelected([]);
    void run(() => startRunningFast());
  };

  const toggleCard = (id: string): void => {
    setSelected((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };

  const play = (): void => {
    if (!snapshot || selected.length === 0) return;
    const gameId = snapshot.id;
    const cardIds = [...selected];
    void run(() => playRunningFast(gameId, cardIds)).then((succeeded) => {
      if (succeeded) setSelected([]);
    });
  };

  const pass = (): void => {
    if (snapshot) void run(() => passRunningFast(snapshot.id));
  };

  const myTurn = snapshot?.phase === 'playing' && snapshot.currentSeat === 0;
  const humanHand = snapshot?.players.find((player) => player.seat === 0)?.hand ?? [];
  const lastPlay = snapshot?.lastPlay;
  const rankOrder = rules?.displayOrder.ranks ?? [];
  const suitOrder = rules?.displayOrder.suits ?? [];

  return (
    <GameLayout title="跑得快" subtitle="1 名真人玩家 VS 2 名电脑玩家" onBack={onBack}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-void-900/50 px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <StatusChip tone={myTurn ? 'cyan' : 'muted'} pulse={myTurn}>
              {snapshot ? (myTurn ? '轮到你出牌' : '等待其他玩家') : '等待开局'}
            </StatusChip>
            <StatusChip tone="pink">三人回合制</StatusChip>
          </div>
          <StatusChip tone="purple">已选 {selected.length} 张</StatusChip>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {OPPONENTS.map(({ seat, name, code }) => {
            const player = snapshot?.players.find((item) => item.seat === seat);
            const active = snapshot?.phase === 'playing' && snapshot.currentSeat === seat;
            return (
              <div
                key={seat}
                className={`relative overflow-hidden rounded-xl border p-4 transition ${
                  active
                    ? 'border-neon-pink/70 bg-neon-pink/10 shadow-[0_0_28px_rgba(255,61,242,0.22)]'
                    : 'border-white/10 bg-void-900/50'
                }`}
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon-pink/60 to-transparent" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text-main">{name}</p>
                    <p className="mt-1 text-[10px] tracking-[0.2em] text-text-dim uppercase">{code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-neon-pink">{player?.cardCount ?? '—'}</p>
                    <p className="text-[10px] tracking-[0.18em] text-text-dim uppercase">CARDS</p>
                  </div>
                </div>
                <div className="relative mt-3 flex justify-center">
                  {Array.from({ length: Math.min(player?.cardCount ?? 0, 8) }, (_, index) => (
                    <CardBack key={index} compact className="-ml-4 first:ml-0" />
                  ))}
                </div>
                {active && (
                  <StatusChip tone="pink" pulse className="absolute bottom-3 right-3">
                    出牌中
                  </StatusChip>
                )}
              </div>
            );
          })}
        </div>

        <NeonPanel eyebrow="EVENT LOG" title="出牌区" tone="pink">
          <div className="flex min-h-28 flex-col items-center justify-center gap-3 px-5 py-4">
            {lastPlay ? (
              <>
                <StatusChip tone="pink">
                  {PATTERN_LABEL[lastPlay.type]} · 主点数 {lastPlay.mainRank}
                </StatusChip>
                <div className="flex flex-wrap justify-center gap-1">
                  {lastPlay.cards.map((card) => (
                    <PlayingCard key={card.id} rank={card.rank} suit={card.suit} compact />
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-text-dim">
                {snapshot ? '自由出牌 · 请选择牌型' : '出牌区域 · 点击「发牌」开始'}
              </p>
            )}
          </div>
        </NeonPanel>

        <NeonPanel
          eyebrow="PLAYER UNIT"
          title="我的手牌"
          tone={myTurn ? 'cyan' : 'muted'}
        >
          <div className="px-5 py-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-xs text-text-dim">
                {myTurn ? '选择要打出的牌组' : snapshot ? '等待其他玩家行动…' : '尚未开局'}
              </span>
              <StatusChip tone={myTurn ? 'cyan' : 'muted'}>
                {myTurn ? '可操作' : '只读'}
              </StatusChip>
            </div>
            <div className="flex min-h-20 flex-wrap justify-center gap-1.5">
              {humanHand.length > 0 ? (
                sortHand(humanHand, rankOrder, suitOrder).map((card) => {
                  const isSelected = selected.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => toggleCard(card.id)}
                      disabled={!myTurn || busy}
                      aria-pressed={isSelected}
                      className={`rounded-lg transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSelected
                          ? '-translate-y-2 shadow-[0_0_22px_rgba(34,230,255,0.55)] ring-2 ring-neon-cyan'
                          : 'hover:-translate-y-1 hover:shadow-[0_0_16px_rgba(255,61,242,0.35)]'
                      }`}
                    >
                      <PlayingCard rank={card.rank} suit={card.suit} compact />
                    </button>
                  );
                })
              ) : (
                <p className="self-center text-sm text-text-dim">
                  {snapshot ? '手牌已出完' : '发牌后显示手牌'}
                </p>
              )}
            </div>
          </div>
        </NeonPanel>

        {snapshot?.result && (
          <div className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-center text-lg font-bold tracking-[0.16em] text-signal-green">
            {snapshot.result === 'win' ? '胜利 / WIN' : '电脑玩家获胜 / LOSE'}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <NeonButton onClick={play} disabled={!myTurn || selected.length === 0 || busy}>
            出牌 / PLAY
          </NeonButton>
          <NeonButton
            variant="secondary"
            onClick={pass}
            disabled={!myTurn || !lastPlay || busy}
          >
            不要 / PASS
          </NeonButton>
          <NeonButton variant="ghost" onClick={start} disabled={busy}>
            {snapshot ? '重新开始' : '发牌'}
          </NeonButton>
        </div>

        {actionError && (
          <p className="rounded-lg border border-signal-red/30 bg-signal-red/10 px-4 py-2 text-center text-sm text-signal-red">
            {actionError}
          </p>
        )}
        {busy && <p className="text-center text-xs text-text-dim">正在同步后端状态…</p>}

        <section className="grid gap-4 md:grid-cols-2">
          <NeonPanel tone="purple" eyebrow="RULESET" title="规则协议">
            <div className="px-5 py-4">
              {rulesError ? (
                <p className="text-sm text-signal-red">{rulesError}</p>
              ) : rules ? (
                <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-text-muted marker:text-neon-purple">
                  {rules.rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-text-dim">规则加载中…</p>
              )}
            </div>
          </NeonPanel>

          <GameStatsPanel gameId="running-fast" refreshKey={refreshKey} />
        </section>
      </div>
    </GameLayout>
  );
}
