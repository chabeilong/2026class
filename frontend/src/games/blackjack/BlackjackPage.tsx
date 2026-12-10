import { useEffect, useState } from 'react';

import type { BlackjackSnapshot, GameOutcome, GameRulesPayload } from '../../api';
import {
  bonusDrawBlackjack,
  drawBlackjack,
  fetchGameRules,
  redrawBlackjack,
  startBlackjack,
} from '../../api';
import { CardBack, PlayingCard } from '../../components/cards/PlayingCard';
import { GameLayout } from '../../components/layout/GameLayout';
import { GameStatsPanel } from '../../components/stats/GameStatsPanel';
import { NeonButton } from '../../components/ui/NeonButton';
import { NeonPanel } from '../../components/ui/NeonPanel';
import { StatusChip } from '../../components/ui/StatusChip';

interface BlackjackPageProps {
  onBack: () => void;
}

const OUTCOME_LABEL = {
  win: { text: '胜利 / WIN', tone: 'text-neon-blue', chip: 'blue' },
  lose: { text: '败北 / LOSE', tone: 'text-signal-red', chip: 'red' },
  draw: { text: '平局 / DRAW', tone: 'text-text-muted', chip: 'muted' },
} as const satisfies Record<
  GameOutcome,
  { text: string; tone: string; chip: 'blue' | 'red' | 'muted' }
>;

function HandPanel({
  eyebrow,
  title,
  total,
  hiddenCount,
  cards,
  placeholder,
  tone,
}: {
  eyebrow: string;
  title: string;
  total: number | null;
  hiddenCount?: number;
  cards: readonly { id: string; rank: string; suit: 'spade' | 'heart' | 'club' | 'diamond' }[];
  placeholder: readonly ('spade' | 'heart' | 'club' | 'diamond')[];
  tone: 'blue' | 'cyan';
}) {
  return (
    <NeonPanel eyebrow={eyebrow} title={title} tone={tone} surface="table">
      <div className="flex flex-col items-center gap-4 px-5 py-6">
        <div className="flex min-h-28 flex-wrap items-center justify-center gap-3">
          {cards.length > 0 ? (
            <>
              {cards.map((card) => (
                <PlayingCard key={card.id} rank={card.rank} suit={card.suit} />
              ))}
              {Array.from({ length: hiddenCount ?? 0 }, (_, index) => (
                <CardBack key={`hidden-${index}`} />
              ))}
            </>
          ) : (
            placeholder.map((suit, index) => (
              <PlayingCard key={`${suit}-${index}`} rank="?" suit={suit} className="opacity-40" />
            ))
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-[10px] tracking-[0.24em] text-text-dim">点数</span>
          <span className="text-3xl font-bold text-text-main drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
            {total ?? '—'}
          </span>
          <span className="text-xs text-text-dim">点</span>
        </div>
      </div>
    </NeonPanel>
  );
}

export function BlackjackPage({ onBack }: BlackjackPageProps) {
  const [rules, setRules] = useState<GameRulesPayload | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<BlackjackSnapshot | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const payload = await fetchGameRules('blackjack');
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

  const run = async (action: () => Promise<BlackjackSnapshot>): Promise<void> => {
    setBusy(true);
    setActionError(null);
    try {
      const next = await action();
      setSnapshot(next);
      if (next.phase === 'finished') {
        setRefreshKey((key) => key + 1);
      }
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : '操作失败');
    } finally {
      setBusy(false);
    }
  };

  const start = (): void => {
    void run(() => startBlackjack());
  };

  const bonusDraw = (): void => {
    if (snapshot) void run(() => bonusDrawBlackjack(snapshot.id));
  };

  const drawNext = (): void => {
    if (snapshot) void run(() => drawBlackjack(snapshot.id));
  };

  const redraw = (): void => {
    if (snapshot) void run(() => redrawBlackjack(snapshot.id));
  };

  const outcome = snapshot?.outcome ? OUTCOME_LABEL[snapshot.outcome] : null;

  return (
    <>
      <GameLayout title="21 点" subtitle="多回合抽牌 · 单人 VS 电脑庄家" onBack={onBack}>
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3">
            <div className="flex flex-wrap gap-2">
              <StatusChip
                tone={snapshot?.phase === 'finished' ? 'muted' : 'cyan'}
                pulse={!snapshot || snapshot.phase === 'playing'}
              >
                {snapshot
                  ? snapshot.phase === 'playing'
                    ? `第 ${snapshot.round} 回合`
                    : '对局结束'
                  : '等待开局'}
              </StatusChip>
              <StatusChip tone="blue" className="hidden sm:inline-flex">
                公平对局
              </StatusChip>
              {snapshot?.phase === 'playing' && snapshot.canBonusDraw && (
                <StatusChip tone="yellow">本回合可加抽</StatusChip>
              )}
              {snapshot?.phase === 'playing' && !snapshot.canRedraw && (
                <StatusChip tone="muted">弃牌已用</StatusChip>
              )}
            </div>
            {snapshot && <StatusChip tone="muted">牌堆剩余 {snapshot.remainingCards}</StatusChip>}
          </div>

          <div className="mx-auto w-full max-w-2xl">
            <HandPanel
              eyebrow="庄家"
              title="庄家 · 对面"
              tone="blue"
              total={snapshot ? snapshot.dealerTotal : null}
              hiddenCount={snapshot?.dealerHiddenCount}
              cards={snapshot?.dealerCards ?? []}
              placeholder={['spade', 'heart']}
            />
            <div className="mt-4 flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-black/20 px-5 py-4 text-center">
              <p className="text-[10px] tracking-[0.28em] text-text-dim uppercase">
                桌面中央 · Table Center
              </p>
              <p className="text-sm text-text-muted">
                {snapshot ? `第 ${snapshot.round} 回合 · 双方各抽 1 张` : '点击「开始对局」发牌'}
              </p>
            </div>
            <div className="mt-4">
              <HandPanel
                eyebrow="玩家"
                title="我 · 手牌（下方）"
                tone="cyan"
                total={snapshot ? snapshot.playerTotal : null}
                cards={snapshot?.playerCards ?? []}
                placeholder={['club', 'diamond']}
              />
            </div>
          </div>

          {outcome && (
            <div
              className={`rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-center text-lg font-bold tracking-[0.16em] ${outcome.tone}`}
            >
              {outcome.text}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            {!snapshot && (
              <NeonButton onClick={start} disabled={busy} className="min-w-32">
                开始对局
              </NeonButton>
            )}
            {snapshot?.phase === 'playing' && (
              <>
                {snapshot.canBonusDraw && (
                  <NeonButton variant="secondary" onClick={bonusDraw} disabled={busy}>
                    加抽一张
                  </NeonButton>
                )}
                <NeonButton onClick={drawNext} disabled={busy} className="min-w-40">
                  {snapshot.round === 1 ? '进入下一回合' : `第 ${snapshot.round + 1} 回合 · 抽牌`}
                </NeonButton>
                {snapshot.canRedraw && (
                  <NeonButton variant="ghost" onClick={redraw} disabled={busy}>
                    弃牌重抽
                  </NeonButton>
                )}
              </>
            )}
            {snapshot && (
              <NeonButton variant="ghost" onClick={start} disabled={busy}>
                重新开始
              </NeonButton>
            )}
          </div>

          {snapshot?.phase === 'playing' && (
            <p className="text-center text-xs leading-relaxed text-text-dim">
              第一回合可以额外加抽一张；之后每回合双方各抽一张，任意一方超过 21 点即爆牌。
            </p>
          )}

          {actionError && (
            <p className="rounded-lg border border-signal-red/30 bg-signal-red/10 px-4 py-2 text-center text-sm text-signal-red">
              {actionError}
            </p>
          )}
          {busy && <p className="text-center text-xs text-text-dim">正在更新牌局…</p>}
        </div>
      </GameLayout>

      <section className="mx-auto mt-6 grid w-full max-w-6xl gap-4 md:grid-cols-2">
        <NeonPanel tone="blue" eyebrow="玩法规则" title="规则说明">
          <div className="px-5 py-4">
            {rulesError ? (
              <p className="text-sm text-signal-red">{rulesError}</p>
            ) : rules ? (
              <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-text-muted marker:text-signal-gold">
                {rules.rules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-text-dim">规则加载中…</p>
            )}
          </div>
        </NeonPanel>

        <GameStatsPanel gameId="blackjack" refreshKey={refreshKey} />
      </section>
    </>
  );
}
