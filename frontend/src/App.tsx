import { useCallback, useEffect, useState } from 'react';

import type { GameDescriptor, HealthPayload } from './api';
import { fetchGames, fetchHealth } from './api';
import { CardBack, PlayingCard } from './components/cards/PlayingCard';
import { GameCard } from './components/lobby/GameCard';
import { LobbyBackdrop } from './components/lobby/LobbyBackdrop';
import { NeonButton } from './components/ui/NeonButton';
import { NeonPanel } from './components/ui/NeonPanel';
import { StatusChip } from './components/ui/StatusChip';
import { GAME_PAGES } from './games/registry';

type View = 'lobby' | GameDescriptor['id'];

const DATABASE_LABEL = {
  connected: { text: '战绩已就绪', tone: 'blue' },
  'not-configured': { text: '战绩暂不可用', tone: 'yellow' },
  unreachable: { text: '战绩暂不可用', tone: 'red' },
} as const;

function StatusPill({ health, error }: { health: HealthPayload | null; error: string | null }) {
  if (error) {
    return <StatusChip tone="red">暂时无法连接</StatusChip>;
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
      <StatusChip tone="blue" pulse>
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
          setHealthError(caught instanceof Error ? caught.message : '连接失败，请稍后重试');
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
  const ActivePage = view === 'lobby' ? null : GAME_PAGES[view];

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-void-950/90 backdrop-blur-2xl">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={backToLobby}
            className="group flex items-center gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon-blue"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/5 text-sm font-bold text-text-main shadow-[0_8px_20px_rgba(0,0,0,0.5)] [clip-path:polygon(0_0,calc(100%_-_8px)_0,100%_8px,100%_100%,8px_100%,0_calc(100%_-_8px))]">
              P
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold tracking-[0.16em] text-text-main">
                POKER<span className="text-neon-blue">{'//'}</span>PLAYGROUND
              </span>
              <span className="text-[10px] tracking-[0.28em] text-text-dim uppercase">
                STARGRID CARD CLUB
              </span>
            </span>
          </button>
          <StatusPill health={health} error={healthError} />
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-6xl px-5 py-8">
        {view === 'lobby' && (
          <>
            <LobbyBackdrop />
            <div className="relative z-10">
              <NeonPanel tone="purple" surface="solid" className="mb-8 px-7 py-10">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative z-10 max-w-xl">
                    <div className="flex items-center gap-3 text-[11px] tracking-[0.3em] text-text-muted uppercase">
                      <span className="h-px w-8 bg-white/30" />
                      Stargrid Online / Game Lobby
                    </div>
                    <h1 className="mt-4 text-4xl font-bold leading-tight text-[#8B7DE0] sm:text-5xl">
                      接入牌局
                    </h1>
                    <p className="mt-4 text-sm leading-relaxed text-text-muted">
                      发牌、出牌和胜负都由系统统一处理，你只需要选择想打的牌，轻松享受每一局。
                      选择玩法，进入牌桌，马上开始。
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      <StatusChip tone="cyan">三玩法在线</StatusChip>
                      <StatusChip tone="yellow">实时对局状态</StatusChip>
                      <StatusChip tone="blue">公平对局</StatusChip>
                    </div>
                    <NeonButton
                      variant="gold"
                      className="mt-7"
                      onClick={() =>
                        document
                          .getElementById('game-select')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                    >
                      选择玩法 <span aria-hidden="true">→</span>
                    </NeonButton>
                  </div>

                  <div className="relative hidden h-44 w-80 shrink-0 lg:block">
                    <CardBack className="absolute left-40 top-9 z-0 rotate-6" />
                    <PlayingCard
                      rank="A"
                      suit="spade"
                      className="absolute left-4 top-6 z-20 -rotate-3"
                    />
                    <PlayingCard
                      rank="7"
                      suit="heart"
                      className="absolute left-24 top-10 z-10 rotate-3"
                    />
                  </div>
                </div>
              </NeonPanel>

              <section id="game-select">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="text-sm font-semibold tracking-[0.2em] text-[#F5C451] uppercase">
                    选择游戏 / Select Mode
                  </h2>
                  <span className="text-[10px] tracking-[0.24em] text-text-muted">
                    {games.length} 款游戏已就绪
                  </span>
                </div>

                {gamesError ? (
                  <p className="rounded-xl border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">
                    {gamesError}
                  </p>
                ) : games.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-text-dim">
                    正在准备游戏…
                  </p>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {games.map((game) => (
                      <GameCard key={game.id} game={game} onEnter={() => setView(game.id)} />
                    ))}
                  </div>
                )}
              </section>

              <NeonPanel
                tone="muted"
                surface="solid"
                eyebrow="玩法提示"
                title="轻松开局"
                className="mt-8"
              >
                <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-relaxed text-text-muted">
                    21 点、跑得快和斗地主都能直接开局，对战记录会自动保存，随时回来查看。
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <StatusChip tone="purple">三玩法在线</StatusChip>
                    <StatusChip tone="muted">规则统一判定</StatusChip>
                  </div>
                </div>
              </NeonPanel>
            </div>
          </>
        )}

        {ActivePage && <ActivePage onBack={backToLobby} />}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-[11px] tracking-[0.12em] text-text-dim">
        POKER PLAYGROUND // 随时随地，开一局。
      </footer>
    </div>
  );
}
