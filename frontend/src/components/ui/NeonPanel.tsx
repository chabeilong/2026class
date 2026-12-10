import type { ReactNode } from 'react';

type Tone = 'purple' | 'cyan' | 'yellow' | 'blue' | 'magenta' | 'muted';
type Surface = 'glass' | 'table' | 'solid';

interface NeonPanelProps {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  tone?: Tone;
  surface?: Surface;
  className?: string;
}

const TONE_CLASS: Record<Tone, string> = {
  purple: 'border-white/10',
  cyan: 'border-neon-cyan/20',
  yellow: 'border-signal-gold/20',
  blue: 'border-neon-blue/25',
  magenta: 'border-neon-pink/20',
  muted: 'border-white/10',
};

const TONE_BAR: Record<Tone, string> = {
  purple: 'from-white/25 via-white/10 to-transparent',
  cyan: 'from-neon-cyan/40 via-neon-cyan/10 to-transparent',
  yellow: 'from-signal-gold/40 via-signal-gold/10 to-transparent',
  blue: 'from-neon-blue/50 via-neon-blue/15 to-transparent',
  magenta: 'from-neon-pink/40 via-neon-pink/10 to-transparent',
  muted: 'from-white/20 via-white/5 to-transparent',
};

const SURFACE_CLASS: Record<Surface, string> = {
  glass:
    'bg-[linear-gradient(135deg,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.035)_32%,rgba(16,14,32,0.78)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.10),0_24px_70px_rgba(0,0,0,0.62)]',
  table:
    'bg-[linear-gradient(135deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.07)_35%,rgba(42,34,78,0.78)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_50px_rgba(0,0,0,0.45)]',
  solid: 'bg-[#1A1B2F] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_60px_rgba(0,0,0,0.62)]',
};

export function NeonPanel({
  children,
  eyebrow,
  title,
  tone = 'blue',
  surface = 'glass',
  className = '',
}: NeonPanelProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl border ${SURFACE_CLASS[surface]} ring-1 ring-inset ring-white/5 backdrop-blur-2xl [clip-path:polygon(0_0,calc(100%_-_18px)_0,100%_18px,100%_100%,18px_100%,0_calc(100%_-_18px))] ${TONE_CLASS[tone]} ${className}`}
    >
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${TONE_BAR[tone]}`} />
      {surface !== 'solid' && (
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.10)_0%,transparent_32%,transparent_70%,rgba(255,255,255,0.03)_100%)]" />
      )}

      {(eyebrow || title) && (
        <header className="relative flex items-baseline gap-3 border-b border-white/10 px-5 py-3">
          {eyebrow && (
            <span className="text-[10px] tracking-[0.28em] text-text-muted uppercase">
              {eyebrow}
            </span>
          )}
          {title && <h2 className="text-sm font-semibold text-text-main">{title}</h2>}
        </header>
      )}

      <div className="relative">{children}</div>
    </section>
  );
}
