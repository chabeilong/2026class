import type { ReactNode } from 'react';

interface GameLayoutProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: ReactNode;
}

/** 游戏页统一外壳：返回大厅、标题、台面容器 */
export function GameLayout({ title, subtitle, onBack, children }: GameLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-gold-500/40 px-3 py-1.5 text-sm text-cream-200 transition hover:border-gold-500 hover:text-cream-100"
          >
            ← 返回大厅
          </button>
          <div>
            <h1 className="text-xl font-semibold text-cream-100">{title}</h1>
            <p className="text-xs text-cream-200/70">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="felt-surface rounded-3xl border border-gold-500/25 bg-felt-800/70 p-6 shadow-2xl shadow-black/40">
        {children}
      </div>
    </div>
  );
}
