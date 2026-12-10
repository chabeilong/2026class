import { useEffect, useState } from 'react';
import {
  fetchGameRules,
  hitBlackjack,
  startBlackjack,
  standBlackjack,
} from '../../api/client';
import type { BlackjackSnapshot, GameOutcome, GameRulesPayload } from '../../api/client';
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
  win: { text: '胜利 / WIN', tone: 'text-signal-green', chip: 'green' },
  lose: { text: '败北 / LOSE', tone: 'text-signal-red', chip: 'red' },
  draw: { text: '平局 / DRAW', tone: 'text-text-muted', chip: 'muted' },
} as const satisfies Record<
  GameOutcome,
  { text: string; tone: string; chip: 'green' | 'red' | 'muted' }
>;

function HandPanel({
  eyebrow,
  title,
  total,
  hiddenCount,
  cards,
  placeholder,
}: {
  eyebrow: string;
  title: string;
  total: number | null;
  hiddenCount?: number;
  cards: readonly { id: string; rank: string; suit: 'spade' | 'heart' | 'club' | 'diamond' }[];
  placeholder: readonly ('spade' | 'heart' | 'club' | 'diamond')[];
}) {
  return (
    <NeonPanel eyebrow={eyebrow} title={title} tone="cyan">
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
          <span className="text-[10px] tracking-[0.24em] text-text-dim uppercase">TOTAL</span>
          <span className="text-3xl font-bold text-neon-cyan drop-shadow-[0_0_12px_rgba(34,230,255,0.55)]">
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

  const hit = (): void => {
    if (snapshot) void run(() => hitBlackjack(snapshot.id));
  };

  const stand = (): void => {
    if (snapshot) void run(() => standBlackjack(snapshot.id));
  };

  const outcome = snapshot?.outcome ? OUTCOME_LABEL[snapshot.outcome] : null;

  return (
    <GameLayout title="21 点" subtitle="单人 VS 电脑庄家" onBack={onBack}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-void-900/50 px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <StatusChip tone={snapshot?.phase === 'finished' ? 'muted' : 'cyan'} pulse={!snapshot || snapshot.phase === 'player-turn'}>
              {snapshot ? (snapshot.phase === 'player-turn' ? '玩家回合' : '对局结束') : '等待开局'}
            </StatusChip>
            <StatusChip tone="purple" className="hidden sm:inline-flex">
              BACKEND VERIFIED
            </StatusChip>
          </div>
          {snapshot && <StatusChip tone="muted">牌堆剩余 {snapshot.remainingCards}</StatusChip>}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <HandPanel
            eyebrow="DEALER UNIT"
            title="庄家区"
            total={snapshot ? snapshot.dealerTotal : null}
            hiddenCount={snapshot?.dealerHiddenCount}
            cards={snapshot?.dealerCards ?? []}
            placeholder={['spade', 'heart']}
          />
          <HandPanel
            eyebrow="PLAYER UNIT"
            title="玩家区"
            total={snapshot ? snapshot.playerTotal : null}
            cards={snapshot?.playerCards ?? []}
            placeholder={['club', 'diamond']}
          />
        </div>

        {outcome && (
          <div className={`rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-center text-lg font-bold tracking-[0.16em] ${outcome.tone}`}>
            {outcome.text}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          {!snapshot && (
            <NeonButton onClick={start} disabled={busy} className="min-w-32">
              发牌 / START
            </NeonButton>
          )}
          {snapshot?.phase === 'player-turn' && (
            <>
              <NeonButton onClick={hit} disabled={busy} className="min-w-32">
                要牌 HIT
              </NeonButton>
              <NeonButton variant="secondary" onClick={stand} disabled={busy} className="min-w-32">
                停牌 STAND
              </NeonButton>
            </>
          )}
          {snapshot && (
            <NeonButton variant="ghost" onClick={start} disabled={busy}>
              重新开始
            </NeonButton>
          )}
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

          <GameStatsPanel gameId="blackjack" refreshKey={refreshKey} />
        </section>
      </div>
    </GameLayout>
  );
}
