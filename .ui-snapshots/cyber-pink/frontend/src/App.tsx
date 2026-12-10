import { useCallback, useEffect, useState } from 'react';
import { fetchGames, fetchHealth } from './api/client';
import type { GameDescriptor, HealthPayload } from './api/client';
import { CardBack, PlayingCard } from './components/cards/PlayingCard';
import { GameCard } from './components/lobby/GameCard';
import { NeonButton } from './components/ui/NeonButton';
import { NeonPanel } from './components/ui/NeonPanel';
import { StatusChip } from './components/ui/StatusChip';
import { BlackjackPage } from './games/blackjack/BlackjackPage';
import { RunningFastPage } from './games/running-fast/RunningFastPage';

type View = 'lobby' | GameDescriptor['id'];

const DATABASE_LABEL = {
  connected: { text: '数据库在线', tone: 'green' },
  'not-configured': { text: '数据库未配置', tone: 'amber' },
  unreachable: { text: '数据库异常', tone: 'red' },
} as const;

function StatusPill({
  health,
  error,
}: {
  health: HealthPayload | null;
  error: string | null;
}) {
  if (error) {
    return <StatusChip tone="red">后端离线</StatusChip>;
  }

  if (!health) {
    return (
      <StatusChip tone="muted" pulse>
        正在建立连接…
      </StatusChip>
    );
  }

  const database = DATABASE_LABEL[health.database];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusChip tone="green" pulse>
        系统在线
      </StatusChip>
      <StatusChip tone={database.tone}>{database.text}</StatusChip>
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
      <header className="sticky top-0 z-50 border-b border-neon-cyan/15 bg-void-900/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={backToLobby}
            className="group flex items-center gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon-cyan"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-neon-cyan/50 bg-neon-cyan/10 text-sm font-bold text-neon-cyan shadow-[0_0_18px_rgba(34,230,255,0.35)] [clip-path:polygon(0_0,calc(100%_-_8px)_0,100%_8px,100%_100%,8px_100%,0_calc(100%_-_8px))]">
              P
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold tracking-[0.16em] text-text-main">
                POKER<span className="text-neon-cyan">//</span>PLAYGROUND
              </span>
              <span className="text-[10px] tracking-[0.28em] text-text-dim uppercase">
                Tactical Card Terminal
              </span>
            </span>
          </button>
          <StatusPill health={health} error={healthError} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        {view === 'lobby' && (
          <>
            <NeonPanel tone="cyan" className="mb-8 px-7 py-10">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative z-10 max-w-xl">
                  <div className="flex items-center gap-3 text-[11px] tracking-[0.3em] text-neon-cyan uppercase">
                    <span className="h-px w-8 bg-neon-cyan" />
                    System Online / Game Lobby
                  </div>
                  <h1 className="mt-4 text-4xl font-bold leading-tight text-text-main sm:text-5xl">
                    接入牌局<span className="text-neon-pink">终端</span>
                  </h1>
                  <p className="mt-4 text-sm leading-relaxed text-text-muted">
                    规则引擎、发牌与回合推进由后端内核托管；这里只负责把每一次决策渲染成清晰的战术界面。
                    选择玩法，进入牌桌，开始一场数据透明的牌局。
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <StatusChip tone="cyan">双玩法在线</StatusChip>
                    <StatusChip tone="pink">实时对局快照</StatusChip>
                    <StatusChip tone="green">后端权威判定</StatusChip>
                  </div>
                  <NeonButton
                    className="mt-7"
                    onClick={() =>
                      document.getElementById('game-select')?.scrollIntoView({ behavior: 'smooth' })
                    }
                  >
                    选择玩法 <span aria-hidden="true">→</span>
                  </NeonButton>
                </div>

                <div className="relative hidden h-44 w-80 shrink-0 lg:block">
                  <PlayingCard
                    rank="A"
                    suit="spade"
                    className="absolute left-0 top-6 -rotate-12 shadow-[0_0_30px_rgba(34,230,255,0.35)]"
                  />
                  <PlayingCard
                    rank="K"
                    suit="heart"
                    className="absolute left-24 top-0 rotate-6 shadow-[0_0_30px_rgba(255,61,242,0.35)]"
                  />
                  <CardBack className="absolute left-48 top-10 rotate-[18deg] shadow-[0_0_30px_rgba(139,92,246,0.35)]" />
                </div>
              </div>
            </NeonPanel>

            <section id="game-select">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="text-sm font-semibold tracking-[0.2em] text-text-muted uppercase">
                  选择游戏 / Select Mode
                </h2>
                <span className="text-[10px] tracking-[0.24em] text-text-dim">
                  {games.length} MODULES LOADED
                </span>
              </div>

              {gamesError ? (
                <p className="rounded-xl border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">
                  {gamesError}
                </p>
              ) : games.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-text-dim">
                  正在载入游戏模块…
                </p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {games.map((game) => (
                    <GameCard key={game.id} game={game} onEnter={() => setView(game.id)} />
                  ))}
                </div>
              )}
            </section>

            <NeonPanel tone="purple" eyebrow="SYSTEM NOTE" title="当前阶段" className="mt-8">
              <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm leading-relaxed text-text-muted">
                  21 点与跑得快均已接入对局接口，可在页面内直接开局；战绩由后端读写，前端只呈现结果。
                </p>
                <div className="flex flex-wrap gap-2">
                  <StatusChip tone="cyan">双玩法在线</StatusChip>
                  <StatusChip tone="muted">规则后端判定</StatusChip>
                </div>
              </div>
            </NeonPanel>
          </>
        )}

        {view === 'blackjack' && <BlackjackPage onBack={backToLobby} />}
        {view === 'running-fast' && <RunningFastPage onBack={backToLobby} />}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-[11px] tracking-[0.12em] text-text-dim/60">
        POKER PLAYGROUND // RULE ENGINE RESIDES ON SERVER. FRONTEND RENDERS ONLY.
      </footer>
    </div>
  );
}
