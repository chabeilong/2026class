import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold';

interface NeonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary:
    'border-neon-blue/50 bg-gradient-to-r from-neon-blue via-[#3a3a63] to-neon-blue text-white shadow-[0_12px_28px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_34px_rgba(0,0,0,0.6)] [clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%_-_10px))]',
  secondary:
    'border-white/15 bg-white/[0.05] text-text-main hover:border-neon-cyan/40 hover:bg-white/10',
  ghost:
    'border-white/10 bg-white/[0.02] text-text-muted hover:border-neon-blue/40 hover:bg-white/[0.06] hover:text-text-main',
  gold: 'border-[#FFE7A3]/80 bg-gradient-to-r from-[#FFE7A3] via-[#FFD86B] to-[#F5C451] text-[#2e2447] shadow-[0_12px_28px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_34px_rgba(0,0,0,0.6)] [clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%_-_10px))]',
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
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold tracking-wide transition duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 ${VARIANT_CLASS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
