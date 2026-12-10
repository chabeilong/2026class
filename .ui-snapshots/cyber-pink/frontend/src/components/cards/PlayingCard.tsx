export type CardSuit = 'spade' | 'heart' | 'club' | 'diamond';

const SUIT_GLYPH: Record<CardSuit, string> = {
  spade: '♠',
  heart: '♥',
  club: '♣',
  diamond: '♦',
};

const SUIT_COLOR: Record<CardSuit, string> = {
  spade: 'text-neon-cyan',
  club: 'text-neon-cyan',
  heart: 'text-neon-pink',
  diamond: 'text-neon-pink',
};

export interface PlayingCardProps {
  rank: string;
  suit: CardSuit;
  /** 小号样式，用于大厅装饰 */
  compact?: boolean;
  className?: string;
}

export function PlayingCard({ rank, suit, compact = false, className = '' }: PlayingCardProps) {
  const size = compact ? 'h-20 w-14 rounded-lg p-1.5 text-sm' : 'h-28 w-20 rounded-xl p-2 text-xl';
  const glyphSize = compact ? 'text-xl' : 'text-3xl';

  return (
    <div
      aria-label={`${rank} ${suit}`}
      className={`relative flex shrink-0 flex-col justify-between overflow-hidden border border-white/20 bg-[linear-gradient(135deg,rgba(34,230,255,0.18),rgba(139,92,246,0.10)_45%,rgba(255,61,242,0.18))] shadow-[0_0_18px_rgba(34,230,255,0.22)] ring-1 ring-inset ring-white/10 ${size} ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_20%,rgba(255,255,255,0.22)_45%,transparent_70%)] opacity-40" />
      <span className={`relative font-bold leading-none drop-shadow-[0_0_6px_currentColor] ${SUIT_COLOR[suit]}`}>
        {rank}
      </span>
      <span className={`relative self-center leading-none drop-shadow-[0_0_10px_currentColor] ${glyphSize} ${SUIT_COLOR[suit]}`}>
        {SUIT_GLYPH[suit]}
      </span>
      <span
        className={`relative self-end rotate-180 font-bold leading-none drop-shadow-[0_0_6px_currentColor] ${SUIT_COLOR[suit]}`}
      >
        {rank}
      </span>
    </div>
  );
}

export function CardBack({ compact = false, className = '' }: Omit<PlayingCardProps, 'rank' | 'suit'>) {
  const size = compact ? 'h-20 w-14 rounded-lg' : 'h-28 w-20 rounded-xl';

  return (
    <div
      aria-label="card back"
      className={`relative shrink-0 overflow-hidden border border-neon-cyan/40 bg-void-700 shadow-[0_0_18px_rgba(139,92,246,0.25)] ring-1 ring-inset ring-neon-cyan/20 ${size} ${className}`}
    >
      <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,rgba(34,230,255,0.22)_0_2px,transparent_2px_8px)]" />
      <div className="absolute inset-1 border border-neon-pink/30 [clip-path:polygon(0_0,calc(100%_-_8px)_0,100%_8px,100%_100%,8px_100%,0_calc(100%_-_8px))]" />
      <div className="absolute inset-0 grid place-items-center text-neon-cyan/70">
        <span className="text-lg font-bold tracking-[0.2em]">P</span>
      </div>
    </div>
  );
}
