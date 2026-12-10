import type { ReactElement } from 'react';
import type { GameDescriptor } from '../../api/client';
import { CardBack, PlayingCard } from '../cards/PlayingCard';
import { NeonButton } from '../ui/NeonButton';
import { StatusChip } from '../ui/StatusChip';

interface GameCardProps {
  game: GameDescriptor;
  onEnter: () => void;
}

const PREVIEW: Record<GameDescriptor['id'], ReactElement> = {
  blackjack: (
    <>
      <PlayingCard rank="A" suit="spade" compact />
      <CardBack compact className="-ml-6" />
    </>
  ),
  'running-fast': (
    <>
      <PlayingCard rank="K" suit="heart" compact />
      <PlayingCard rank="Q" suit="diamond" compact className="-ml-6" />
    </>
  ),
};

export function GameCard({ game, onEnter }: GameCardProps) {
  return (
    <article className="group relative min-h-[260px] overflow-hidden rounded-2xl border border-neon-cyan/25 bg-void-800/70 p-6 shadow-[0_0_28px_rgba(5,8,22,0.8)] transition duration-300 hover:-translate-y-1 hover:border-neon-cyan/70 hover:shadow-[0_0_38px_rgba(34,230,255,0.18)] [clip-path:polygon(0_0,calc(100%_-_20px)_0,100%_20px,100%_100%,20px_100%,0_calc(100%_-_20px))]">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_0%,rgba(255,61,242,0.14),transparent_52%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:repeating-linear-gradient(0deg,rgba(34,230,255,0.05)_0_1px,transparent_1px_4px)]" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.3em] text-neon-cyan uppercase">
            {game.subtitle}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-wide text-text-main">{game.name}</h2>
        </div>
        <div className="flex rounded-xl border border-white/10 bg-void-900/60 p-2 shadow-inner shadow-black/40">
          {PREVIEW[game.id]}
        </div>
      </div>

      <p className="relative mt-5 text-sm leading-relaxed text-text-muted">{game.description}</p>

      <div className="relative mt-6 flex items-center justify-between gap-3">
        <StatusChip tone="muted">{game.players}</StatusChip>
        <NeonButton onClick={onEnter} aria-label={`进入${game.name}`}>
          进入游戏 <span aria-hidden="true">→</span>
        </NeonButton>
      </div>
    </article>
  );
}
