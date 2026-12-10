export type CardSuit = 'spade' | 'heart' | 'club' | 'diamond';

const SUIT_GLYPH: Record<CardSuit, string> = {
  spade: '♠',
  heart: '♥',
  club: '♣',
  diamond: '♦',
};

const SUIT_COLOR: Record<CardSuit, string> = {
  spade: 'text-slate-900',
  club: 'text-slate-900',
  heart: 'text-rose-600',
  diamond: 'text-rose-600',
};

export interface PlayingCardProps {
  rank: string;
  suit: CardSuit;
  /** 小号样式，用于大厅装饰 */
  compact?: boolean;
  className?: string;
}

export function PlayingCard({ rank, suit, compact = false, className = '' }: PlayingCardProps) {
  const size = compact ? 'h-20 w-14 text-lg' : 'h-28 w-20 text-2xl';

  return (
    <div
      className={`relative flex flex-col justify-between rounded-xl bg-cream-100 p-2 shadow-lg shadow-black/40 ring-1 ring-black/10 ${size} ${className}`}
    >
      <span className={`font-semibold leading-none ${SUIT_COLOR[suit]}`}>{rank}</span>
      <span className={`self-center text-3xl leading-none ${SUIT_COLOR[suit]}`}>
        {SUIT_GLYPH[suit]}
      </span>
      <span className={`self-end rotate-180 font-semibold leading-none ${SUIT_COLOR[suit]}`}>
        {rank}
      </span>
    </div>
  );
}

export function CardBack({ compact = false, className = '' }: Omit<PlayingCardProps, 'rank' | 'suit'>) {
  const size = compact ? 'h-20 w-14' : 'h-28 w-20';

  return (
    <div
      className={`rounded-xl bg-felt-600 ring-1 ring-gold-500/40 shadow-lg shadow-black/40 ${size} ${className}`}
      style={{
        backgroundImage:
          'repeating-linear-gradient(45deg, rgba(233,195,104,0.18) 0 4px, transparent 4px 8px)',
      }}
    />
  );
}
