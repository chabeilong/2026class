import { useEffect, useState } from 'react';

import type {
  DoudizhuCard,
  DoudizhuPatternType,
  DoudizhuSnapshot,
  GameRulesPayload,
} from '../../api';
import { bidDoudizhu, fetchGameRules, passDoudizhu, playDoudizhu, startDoudizhu } from '../../api';
import { CardBack, PlayingCard } from '../../components/cards/PlayingCard';
import { GameLayout } from '../../components/layout/GameLayout';
import { SeatPanel } from '../../components/layout/SeatPanel';
import { GameStatsPanel } from '../../components/stats/GameStatsPanel';
import { NeonButton } from '../../components/ui/NeonButton';
import { NeonPanel } from '../../components/ui/NeonPanel';
import { StatusChip } from '../../components/ui/StatusChip';

interface DoudizhuPageProps {
  onBack: () => void;
}

const SEAT_NAMES = ['我', '电脑玩家 A', '电脑玩家 B'];
const OPPONENTS = [1, 2];

function seatName(seat: number): string {
  return SEAT_NAMES[seat] ?? '电脑玩家';
}

const PATTERN_LABEL: Record<DoudizhuPatternType, string> = {
  single: '单张',
  pair: '对子',
  triple: '三张',
  'triple-single': '三带一',
  'triple-pair': '三带二',
  straight: '顺子',
  'double-straight': '连对',
  plane: '飞机',
  'plane-single': '飞机带单',
  'plane-pair': '飞机带对',
  bomb: '炸弹',
  rocket: '王炸',
};

function sortHand(
  cards: readonly DoudizhuCard[],
  rankOrder: readonly string[],
  suitOrder: readonly string[],
): DoudizhuCard[] {
  if (rankOrder.length === 0) return [...cards];
  return [...cards].sort((a, b) => {
    const rankDiff = rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank);
    if (rankDiff !== 0) return rankDiff;
    return suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit);
  });
}

function bidLabel(bid: number | null): string {
  if (bid === null) return '未叫';
  return bid === 0 ? '不叫' : `${bid} 分`;
}

function highestBidOf(snapshot: DoudizhuSnapshot | null): number {
  if (!snapshot) return 0;
  return Math.max(0, ...snapshot.players.map((player) => player.bid ?? 0));
}

export function DoudizhuPage({ onBack }: DoudizhuPageProps) {
  const [rules, setRules] = useState<GameRulesPayload | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<DoudizhuSnapshot | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const payload = await fetchGameRules('doudizhu');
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

  const run = async (action: () => Promise<DoudizhuSnapshot>): Promise<boolean> => {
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
    void run(() => startDoudizhu());
  };

  const handleBid = (score: number): void => {
    if (snapshot) void run(() => bidDoudizhu(snapshot.id, score));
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
    void run(() => playDoudizhu(gameId, cardIds)).then((succeeded) => {
      if (succeeded) setSelected([]);
    });
  };

  const pass = (): void => {
    if (snapshot) void run(() => passDoudizhu(snapshot.id));
  };

  const myTurn =
    snapshot !== null &&
    (snapshot.phase === 'bidding' || snapshot.phase === 'playing') &&
    snapshot.currentSeat === 0;
  const myPlayer = snapshot?.players.find((player) => player.seat === 0);
  const humanHand = myPlayer?.hand ?? [];
  const highestBid = highestBidOf(snapshot);
  const rankOrder: readonly string[] = [
    ...(rules?.displayOrder.ranks ?? []),
    ...(rules?.displayOrder.jokers ?? []),
  ];
  const suitOrder: readonly string[] = rules?.displayOrder.suits ?? [];
  const lastPlay = snapshot?.lastPlay ?? null;

  return (
    <>
      <GameLayout title="斗地主" subtitle="1 名真人玩家 VS 2 名电脑玩家" onBack={onBack}>
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3">
            <div className="flex flex-wrap gap-2">
              <StatusChip tone={myTurn ? 'cyan' : 'muted'} pulse={myTurn}>
                {!snapshot
                  ? '等待开局'
                  : snapshot.phase === 'bidding'
                    ? myTurn
                      ? '轮到你叫分'
                      : '等待电脑叫分'
                    : snapshot.phase === 'playing'
                      ? myTurn
                        ? '轮到你出牌'
                        : '等待电脑出牌'
                      : '本局已结束'}
              </StatusChip>
              {snapshot && snapshot.landlordSeat !== null && (
                <StatusChip tone="yellow">地主：{seatName(snapshot.landlordSeat)}</StatusChip>
              )}
              <StatusChip tone="blue">三人叫分</StatusChip>
            </div>
            <StatusChip tone="cyan">已选 {selected.length} 张</StatusChip>
          </div>

          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)_minmax(0,1fr)]">
            {OPPONENTS.map((seat) => {
              const player = snapshot?.players.find((item) => item.seat === seat);
              const active =
                snapshot !== null &&
                (snapshot.phase === 'bidding' || snapshot.phase === 'playing') &&
                snapshot.currentSeat === seat;
              const playedHere = lastPlay !== null && snapshot?.lastPlaySeat === seat;
              return (
                <SeatPanel
                  key={seat}
                  name={seatName(seat)}
                  caption={player?.isLandlord ? '地主 / LANDLORD' : '农民 / FARMER'}
                  cardCount={player?.cardCount}
                  active={active}
                  badge="行动中"
                  align={seat === 1 ? 'left' : 'right'}
                  className={
                    seat === 1 ? 'md:col-start-1 md:row-start-1' : 'md:col-start-3 md:row-start-1'
                  }
                >
                  <p className="text-xs text-text-muted">叫分：{bidLabel(player?.bid ?? null)}</p>
                  <div className="mt-2 flex justify-center">
                    {Array.from({ length: Math.min(player?.cardCount ?? 0, 8) }, (_, index) => (
                      <CardBack key={index} compact className="-ml-4 first:ml-0" />
                    ))}
                  </div>
                  {playedHere && (
                    <div className="mt-2 flex flex-wrap justify-center gap-1 border-t border-white/10 pt-2">
                      {lastPlay?.cards.map((card) => (
                        <PlayingCard key={card.id} rank={card.rank} suit={card.suit} compact />
                      ))}
                    </div>
                  )}
                </SeatPanel>
              );
            })}

            <div className="flex min-h-[300px] flex-col rounded-2xl border border-dashed border-white/15 bg-black/20 px-5 py-4 md:col-start-2 md:row-start-1">
              <div className="flex flex-col items-center gap-2">
                <p className="text-[10px] tracking-[0.28em] text-text-dim uppercase">
                  底牌 · Bottom Cards
                </p>
                <div className="flex flex-wrap justify-center gap-1">
                  {snapshot ? (
                    snapshot.bottomCards ? (
                      snapshot.bottomCards.map((card) => (
                        <PlayingCard key={card.id} rank={card.rank} suit={card.suit} compact />
                      ))
                    ) : (
                      Array.from({ length: 3 }, (_, index) => <CardBack key={index} compact />)
                    )
                  ) : (
                    <p className="text-sm text-text-dim">开局后揭晓底牌</p>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
                {lastPlay ? (
                  <>
                    <StatusChip tone="blue">
                      {seatName(snapshot?.lastPlaySeat ?? 0)} · {PATTERN_LABEL[lastPlay.type]}
                    </StatusChip>
                    <div className="flex flex-wrap justify-center gap-1">
                      {lastPlay.cards.map((card) => (
                        <PlayingCard key={card.id} rank={card.rank} suit={card.suit} compact />
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-text-dim">
                    {snapshot
                      ? snapshot.phase === 'playing'
                        ? '自由出牌 · 请选择牌型'
                        : '等待叫分结束'
                      : '出牌区域 · 点击「发牌」开始'}
                  </p>
                )}
              </div>
            </div>
          </div>

          <NeonPanel
            eyebrow="我的手牌"
            title="我 · 选牌出牌"
            tone={myTurn ? 'cyan' : 'muted'}
            surface="table"
            className="mt-5"
          >
            <div className="px-5 py-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs text-text-dim">
                  {snapshot ? `${humanHand.length} 张手牌` : '尚未开局'}
                </span>
                <StatusChip tone={myTurn ? 'cyan' : 'muted'}>
                  {myTurn ? '可操作' : '等待中'}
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
                        disabled={!myTurn || busy || snapshot?.phase !== 'playing'}
                        aria-pressed={isSelected}
                        className={`rounded-lg transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan disabled:cursor-not-allowed disabled:opacity-60 ${
                          isSelected
                            ? '-translate-y-2 shadow-[0_14px_28px_rgba(0,0,0,0.65)] ring-2 ring-neon-blue'
                            : 'hover:-translate-y-1 hover:shadow-[0_14px_24px_rgba(0,0,0,0.55)]'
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
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center text-lg font-bold tracking-[0.16em] text-neon-blue">
              {snapshot.result === 'win' ? '胜利 / WIN' : '失败 / LOSE'}
              <span className="ml-2 text-xs font-normal tracking-normal text-text-muted">
                {snapshot.landlordSeat === 0 ? '你是地主' : '你是农民'}
              </span>
            </div>
          )}

          {snapshot?.phase === 'bidding' && myTurn && (
            <div className="flex flex-wrap justify-center gap-3">
              {[0, 1, 2, 3].map((score) => (
                <NeonButton
                  key={score}
                  variant={score === 0 ? 'secondary' : 'primary'}
                  onClick={() => handleBid(score)}
                  disabled={busy || (score > 0 && score <= highestBid)}
                >
                  {score === 0 ? '不叫' : `叫 ${score} 分`}
                </NeonButton>
              ))}
            </div>
          )}

          {snapshot?.phase === 'playing' && (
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
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <NeonButton variant="ghost" onClick={start} disabled={busy}>
              {snapshot ? '重新开始' : '发牌'}
            </NeonButton>
          </div>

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

        <GameStatsPanel gameId="doudizhu" refreshKey={refreshKey} />
      </section>
    </>
  );
}
