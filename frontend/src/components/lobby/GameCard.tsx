import type { GameDescriptor } from '../../api';
import { CardBack, PlayingCard } from '../cards/PlayingCard';
import { NeonButton } from '../ui/NeonButton';
import { StatusChip } from '../ui/StatusChip';

interface GameCardProps {
  game: GameDescriptor;
  onEnter: () => void;
}

/** 卡牌落下的位置：等距错位 + 逐渐增大倾角，避免杂乱。 */
const PREVIEW_SLOTS = [
  'left-2 top-8 z-10 -rotate-6',
  'left-10 top-6 z-20 -rotate-2',
  'left-[72px] top-4 z-30 rotate-2',
  'left-[104px] top-2 z-40 rotate-6',
] as const;

function CardPreview({ gameId }: { gameId: GameDescriptor['id'] }) {
  let cards;
  if (gameId === 'blackjack') {
    cards = [
      <CardBack key="back" compact />,
      <PlayingCard key="a" rank="A" suit="spade" compact />,
      <PlayingCard key="7" rank="7" suit="heart" compact />,
    ];
  } else if (gameId === 'doudizhu') {
    cards = [
      <CardBack key="back" compact />,
      <PlayingCard key="big" rank="big-joker" suit="joker" compact />,
      <PlayingCard key="small" rank="small-joker" suit="joker" compact />,
      <PlayingCard key="3" rank="3" suit="spade" compact />,
    ];
  } else {
    cards = [
      <CardBack key="back" compact />,
      <PlayingCard key="k" rank="K" suit="heart" compact />,
      <PlayingCard key="9" rank="9" suit="club" compact />,
    ];
  }

  return (
    <div className="relative h-32 w-48">
      {cards.map((card, index) => (
        <div key={card.key} className={`absolute ${PREVIEW_SLOTS[index]}`}>
          {card}
        </div>
      ))}
    </div>
  );
}

export function GameCard({ game, onEnter }: GameCardProps) {
  return (
    <article className="group relative min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#1A1B2F] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_60px_rgba(0,0,0,0.62)] ring-1 ring-inset ring-white/5 backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-[#F5C451]/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_26px_70px_rgba(0,0,0,0.72)] [clip-path:polygon(0_0,calc(100%_-_20px)_0,100%_20px,100%_100%,20px_100%,0_calc(100%_-_20px))]">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-white/40 via-white/60 to-transparent" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.3em] text-[#F5C451] uppercase">
            {game.subtitle}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-wide text-[#F5C451]">{game.name}</h2>
        </div>
        <div className="relative h-32 w-48 shrink-0">
          <CardPreview gameId={game.id} />
        </div>
      </div>

      <p className="relative mt-5 text-sm leading-relaxed text-text-muted">{game.description}</p>

      <div className="relative mt-6 flex items-center justify-between gap-3">
        <StatusChip tone="muted" className="border-[#F5C451]/50 bg-[#F5C451]/10 text-[#F5C451]">
          {game.players}
        </StatusChip>
        <NeonButton variant="gold" onClick={onEnter} aria-label={`进入${game.name}`}>
          进入游戏 <span aria-hidden="true">→</span>
        </NeonButton>
      </div>
    </article>
  );
}
