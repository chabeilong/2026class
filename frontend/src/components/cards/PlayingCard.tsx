export type CardSuit = 'spade' | 'heart' | 'club' | 'diamond' | 'joker';

const SUIT_GLYPH: Record<Exclude<CardSuit, 'joker'>, string> = {
  spade: '♠',
  heart: '♥',
  club: '♣',
  diamond: '♦',
};

const RED_SUITS = new Set<CardSuit>(['heart', 'diamond']);

export interface PlayingCardProps {
  rank: string;
  suit: CardSuit;
  compact?: boolean;
  className?: string;
}

export function PlayingCard({ rank, suit, compact = false, className = '' }: PlayingCardProps) {
  const isJoker = suit === 'joker';
  const ink = isJoker || RED_SUITS.has(suit) ? 'text-[#c0455a]' : 'text-[#2e2a3d]';
  const size = compact ? 'h-20 w-14 rounded-lg p-1.5' : 'h-28 w-20 rounded-xl p-2';
  const cornerSize = compact ? 'text-sm' : 'text-base';
  const glyphSize = compact ? 'text-2xl' : 'text-4xl';

  return (
    <div
      aria-label={
        isJoker ? `${rank === 'big-joker' ? '大' : '小'}王` : `${rank}${SUIT_GLYPH[suit]}`
      }
      className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#d9d3e6] bg-white text-[#2e2a3d] shadow-[0_6px_14px_rgba(0,0,0,0.45)] ${size} ${className}`}
    >
      {isJoker ? (
        <span
          className={`font-serif font-semibold leading-none tracking-[0.08em] ${ink} ${compact ? 'text-[10px]' : 'text-xs'} [text-orientation:upright] [writing-mode:vertical-rl]`}
        >
          Joker
        </span>
      ) : (
        <>
          <span
            className={`absolute left-1.5 top-1 font-serif font-bold leading-none ${ink} ${cornerSize}`}
          >
            {rank}
          </span>
          <span className={`font-serif leading-none ${ink} ${glyphSize}`}>{SUIT_GLYPH[suit]}</span>
          <span
            className={`absolute bottom-1 right-1.5 rotate-180 font-serif font-bold leading-none ${ink} ${cornerSize}`}
          >
            {rank}
          </span>
        </>
      )}
    </div>
  );
}

export function CardBack({
  compact = false,
  className = '',
}: Omit<PlayingCardProps, 'rank' | 'suit'>) {
  const size = compact ? 'h-20 w-14 rounded-lg p-1.5' : 'h-28 w-20 rounded-xl p-2';

  return (
    <div
      aria-label="card back"
      className={`flex shrink-0 items-center justify-center rounded-xl border border-[#d9d3e6] bg-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] ${size} ${className}`}
    >
      <span
        className={`font-serif leading-none text-acid-yellow drop-shadow-[0_1px_1px_rgba(120,90,0,0.45)] ${compact ? 'text-2xl' : 'text-4xl'}`}
      >
        ♢
      </span>
    </div>
  );
}
