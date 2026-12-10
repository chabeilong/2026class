import type { ReactNode } from 'react';

type Tone = 'cyan' | 'pink' | 'purple' | 'muted';

interface NeonPanelProps {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  tone?: Tone;
  className?: string;
}

const TONE_CLASS: Record<Tone, string> = {
  cyan: 'border-neon-cyan/35 shadow-[0_0_32px_rgba(34,230,255,0.10)]',
  pink: 'border-neon-pink/35 shadow-[0_0_32px_rgba(255,61,242,0.10)]',
  purple: 'border-neon-purple/40 shadow-[0_0_32px_rgba(139,92,246,0.12)]',
  muted: 'border-white/10 shadow-black/40',
};

const TONE_BAR: Record<Tone, string> = {
  cyan: 'from-neon-cyan via-neon-cyan/40 to-transparent',
  pink: 'from-neon-pink via-neon-pink/40 to-transparent',
  purple: 'from-neon-purple via-neon-purple/40 to-transparent',
  muted: 'from-white/30 via-white/10 to-transparent',
};

export function NeonPanel({
  children,
  eyebrow,
  title,
  tone = 'cyan',
  className = '',
}: NeonPanelProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl border bg-void-800/70 backdrop-blur-sm [clip-path:polygon(0_0,calc(100%_-_18px)_0,100%_18px,100%_100%,18px_100%,0_calc(100%_-_18px))] ${TONE_CLASS[tone]} ${className}`}
    >
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${TONE_BAR[tone]}`} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(34,230,255,0.05)_0%,transparent_55%)]" />

      {(eyebrow || title) && (
        <header className="relative flex items-baseline gap-3 border-b border-white/5 px-5 py-3">
          {eyebrow && (
            <span className="text-[10px] tracking-[0.28em] text-neon-cyan uppercase">{eyebrow}</span>
          )}
          {title && <h2 className="text-sm font-semibold text-text-main">{title}</h2>}
        </header>
      )}

      <div className="relative">{children}</div>
    </section>
  );
}
