import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

interface NeonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary:
    'border-neon-cyan bg-neon-cyan text-void-900 shadow-[0_0_22px_rgba(34,230,255,0.35)] hover:bg-white hover:shadow-[0_0_30px_rgba(34,230,255,0.55)] [clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%_-_10px))]',
  secondary:
    'border-neon-cyan/50 bg-neon-cyan/5 text-neon-cyan hover:border-neon-cyan hover:bg-neon-cyan/15 hover:shadow-[0_0_18px_rgba(34,230,255,0.20)]',
  ghost:
    'border-white/10 bg-white/5 text-text-muted hover:border-white/25 hover:text-text-main',
};

export function NeonButton({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: NeonButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold tracking-wide transition duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 ${VARIANT_CLASS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
