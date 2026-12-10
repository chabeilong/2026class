import { useCallback, useEffect, useState } from 'react';
import { fetchGames, fetchHealth } from './api/client';
import type { DatabaseStatus, GameDescriptor, HealthPayload } from './api/client';
import { CardBack, PlayingCard } from './components/cards/PlayingCard';
import { GameCard } from './components/lobby/GameCard';
import { BlackjackPage } from './games/blackjack/BlackjackPage';
import { RunningFastPage } from './games/running-fast/RunningFastPage';

type View = 'lobby' | GameDescriptor['id'];

const DATABASE_LABEL: Record<DatabaseStatus, { text: string; tone: string }> = {
  connected: { text: '数据库已连接', tone: 'bg-emerald-500/15 text-emerald-300' },
  'not-configured': { text: '数据库未配置', tone: 'bg-amber-500/15 text-amber-300' },
  unreachable: { text: '数据库连接异常', tone: 'bg-rose-500/15 text-rose-300' },
};

function StatusPill({
  health,
  error,
}: {
  health: HealthPayload | null;
  error: string | null;
}) {
  if (error) {
    return (
      <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs text-rose-300">
        后端未连接
      </span>
    );
  }

  if (!health) {
    return (
      <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-cream-200">
        正在连接后端…
      </span>
    );
  }

  const database = DATABASE_LABEL[health.database];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-300">
        后端正常
      </span>
      <span className={`rounded-full px-3 py-1 text-xs ${database.tone}`}>{database.text}</span>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>('lobby');
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [games, setGames] = useState<GameDescriptor[]>([]);
  const [gamesError, setGamesError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const payload = await fetchHealth();
        if (!cancelled) {
          setHealth(payload);
          setHealthError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setHealthError(caught instanceof Error ? caught.message : '后端连接失败');
        }
      }

      try {
        const list = await fetchGames();
        if (!cancelled) {
          setGames(list);
          setGamesError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setGamesError(caught instanceof Error ? caught.message : '游戏列表加载失败');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const backToLobby = useCallback(() => setView('lobby'), []);

  return (
    <div className="min-h-full">
      <header className="border-b border-gold-500/15 bg-black/20">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={backToLobby}
            className="flex items-baseline gap-2 text-left"
          >
            <span className="text-lg font-semibold tracking-wide text-cream-100">
              Poker Playground
            </span>
            <span className="text-xs text-gold-500">扑克游乐场</span>
          </button>
          <StatusPill health={health} error={healthError} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 py-8">
        {view === 'lobby' && (
          <>
            <section className="felt-surface relative mb-8 overflow-hidden rounded-3xl border border-gold-500/25 bg-felt-800/70 px-6 py-10 shadow-2xl shadow-black/40">
              <div className="relative z-10 max-w-xl">
                <p className="text-xs tracking-[0.3em] text-gold-500 uppercase">Game Lobby</p>
                <h1 className="mt-3 text-3xl font-semibold text-cream-100 sm:text-4xl">
                  坐下来，打一局
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-cream-200">
                  规则判定、发牌与回合推进全部由后端负责，前端只负责呈现牌桌与交互。
                  首期提供 21 点与跑得快，后续玩法持续加入。
                </p>
              </div>

              <div className="pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 items-end gap-0 sm:flex">
                <PlayingCard rank="A" suit="spade" className="rotate-[-12deg]" />
                <PlayingCard rank="K" suit="heart" className="-ml-8 rotate-[6deg]" />
                <CardBack className="-ml-8 rotate-[18deg]" />
              </div>
            </section>

            <section>
              <h2 className="mb-4 text-sm font-semibold tracking-wide text-cream-200/80">
                选择游戏
              </h2>

              {gamesError ? (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {gamesError}
                </p>
              ) : games.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-cream-200/70">
                  游戏列表加载中…
                </p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {games.map((game) => (
                    <GameCard key={game.id} game={game} onEnter={() => setView(game.id)} />
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8 rounded-2xl border border-white/10 bg-black/20 px-5 py-4">
              <h2 className="text-sm font-semibold text-gold-400">当前阶段</h2>
              <p className="mt-2 text-sm leading-relaxed text-cream-200/80">
                第一阶段：工程骨架已就绪，前后端通信打通。21 点完整可玩版本将在第二阶段交付，
                跑得快在第三阶段交付。
              </p>
            </section>
          </>
        )}

        {view === 'blackjack' && <BlackjackPage onBack={backToLobby} />}
        {view === 'running-fast' && <RunningFastPage onBack={backToLobby} />}
      </main>

      <footer className="mx-auto w-full max-w-5xl px-5 pb-8 text-xs text-cream-200/40">
        Poker Playground · 规则判定在后端，前端不参与胜负计算
      </footer>
    </div>
  );
}
