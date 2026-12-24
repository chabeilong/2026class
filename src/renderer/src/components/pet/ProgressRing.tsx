import type { PetDragHandlers } from '../../hooks/use-pet-drag';

interface ProgressRingProps {
  progress: number;
  countdown: string;
  paused: boolean;
  handlers?: PetDragHandlers;
  dragging?: boolean;
}

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({
  progress,
  countdown,
  paused,
  handlers,
  dragging = false,
}: ProgressRingProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const label = paused ? '统计暂停中' : `距离下次休息还有 ${countdown}`;
  const cursorClass = handlers ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : '';

  return (
    <div
      className={`mt-0.5 flex touch-none flex-col items-center ${cursorClass}`}
      data-pet-hit={handlers ? 'true' : undefined}
      role="img"
      aria-label={label}
      {...handlers}
    >
      <svg viewBox="0 0 64 64" className="h-[58px] w-[58px]" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="#FFF8EC"
          fillOpacity="0.92"
          stroke="#E9DCC8"
          strokeWidth="6"
        />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          stroke={paused ? '#B8AFA2' : '#FF9A5C'}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - clamped)}
          transform="rotate(-90 32 32)"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
        <text
          x="32"
          y="36.5"
          textAnchor="middle"
          fontSize={paused ? 10 : 11}
          fontWeight="800"
          fill="#2B2A33"
          fontFamily="Nunito, PingFang SC, sans-serif"
        >
          {paused ? '暂停' : countdown}
        </text>
      </svg>
    </div>
  );
}
