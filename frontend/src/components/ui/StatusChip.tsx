import type { ReactNode } from 'react';

type Tone = 'purple' | 'cyan' | 'yellow' | 'blue' | 'magenta' | 'red' | 'muted';

interface StatusChipProps {
  children: ReactNode;
  tone?: Tone;
  pulse?: boolean;
  className?: string;
}

const TONE_CLASS: Record<Tone, string> = {
  purple: 'border-neon-purple/35 bg-neon-purple/10 text-neon-purple',
  cyan: 'border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan',
  yellow: 'border-signal-gold/30 bg-signal-gold/10 text-signal-gold',
  blue: 'border-neon-blue/30 bg-neon-blue/10 text-neon-blue',
  magenta: 'border-neon-pink/30 bg-neon-pink/10 text-neon-pink',
  red: 'border-signal-red/30 bg-signal-red/10 text-signal-red',
  muted: 'border-white/10 bg-white/5 text-text-dim',
};

const DOT_CLASS: Record<Tone, string> = {
  purple: 'bg-neon-purple',
  cyan: 'bg-neon-cyan',
  yellow: 'bg-signal-gold',
  blue: 'bg-neon-blue',
  magenta: 'bg-neon-pink',
  red: 'bg-signal-red',
  muted: 'bg-text-dim',
};

export function StatusChip({
  children,
  tone = 'muted',
  pulse = false,
  className = '',
}: StatusChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${TONE_CLASS[tone]} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[tone]} ${pulse ? 'motion-safe:animate-pulse' : ''}`}
      />
      {children}
    </span>
  );
}
