import type { ReactNode } from 'react';

interface SeatPanelProps {
  name: string;
  caption?: string;
  cardCount?: number | null;
  active?: boolean;
  badge?: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
  children?: ReactNode;
}

const ALIGN_CLASS = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const;

/** 牌桌上的 opponent / 玩家座位区。不加聚光灯，仅用描边区分当前行动者。 */
export function SeatPanel({
  name,
  caption,
  cardCount,
  active = false,
  badge,
  align = 'center',
  className = '',
  children,
}: SeatPanelProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border p-4 transition ${
        active
          ? 'border-acid-yellow/45 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_14px_34px_rgba(0,0,0,0.45)]'
          : 'border-white/10 bg-white/[0.05]'
      } ${ALIGN_CLASS[align]} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-text-main">{name}</p>
          {caption && (
            <p className="mt-1 text-[10px] tracking-[0.2em] text-text-dim uppercase">{caption}</p>
          )}
        </div>
        {cardCount !== undefined && (
          <div className="text-right">
            <p className="text-2xl font-bold text-signal-gold">{cardCount ?? '—'}</p>
            <p className="text-[10px] tracking-[0.18em] text-text-dim">剩余牌</p>
          </div>
        )}
      </div>

      {children && <div className="relative mt-3">{children}</div>}

      {active && badge && <StatusChipLike label={badge} />}
    </div>
  );
}

function StatusChipLike({ label }: { label: string }) {
  return (
    <span className="absolute bottom-3 right-3 rounded-full border border-acid-yellow/40 bg-void-950/70 px-3 py-0.5 text-[11px] font-medium text-acid-yellow">
      {label}
    </span>
  );
}
