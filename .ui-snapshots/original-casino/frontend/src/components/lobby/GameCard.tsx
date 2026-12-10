import type { ReactElement } from 'react';
import type { GameDescriptor } from '../../api/client';
import { CardBack, PlayingCard } from '../cards/PlayingCard';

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
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-gold-500/20 bg-felt-800/80 p-6 transition hover:border-gold-500/60 hover:bg-felt-700/70">
      <div className="felt-surface pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-gold-500 uppercase">
            {game.subtitle}
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-cream-100">{game.name}</h2>
        </div>
        <div className="flex">{PREVIEW[game.id]}</div>
      </div>

      <p className="relative mt-4 text-sm leading-relaxed text-cream-200">{game.description}</p>

      <div className="relative mt-5 flex items-center justify-between gap-3">
        <span className="rounded-full bg-black/25 px-3 py-1 text-xs text-cream-200">
          {game.players}
        </span>
        <button
          type="button"
          onClick={onEnter}
          className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-felt-900 transition hover:bg-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
        >
          进入游戏
        </button>
      </div>
    </article>
  );
}
