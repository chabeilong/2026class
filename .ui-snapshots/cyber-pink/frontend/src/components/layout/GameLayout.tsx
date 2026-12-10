import type { ReactNode } from 'react';
import { NeonButton } from '../ui/NeonButton';
import { StatusChip } from '../ui/StatusChip';

interface GameLayoutProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: ReactNode;
}

/** 游戏页统一外壳：返回大厅、标题、台面容器 */
export function GameLayout({ title, subtitle, onBack, children }: GameLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <NeonButton variant="ghost" onClick={onBack}>
            ← 返回大厅
          </NeonButton>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-wide text-text-main">{title}</h1>
              <StatusChip tone="cyan" pulse>
                ACTIVE
              </StatusChip>
            </div>
            <p className="mt-1 text-xs text-text-dim">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-neon-cyan/25 bg-void-800/70 p-6 shadow-[0_0_40px_rgba(5,8,22,0.9)] backdrop-blur-sm [clip-path:polygon(0_0,calc(100%_-_24px)_0,100%_24px,100%_100%,24px_100%,0_calc(100%_-_24px))]">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-neon-cyan via-neon-purple to-transparent" />
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:repeating-linear-gradient(0deg,rgba(34,230,255,0.03)_0_1px,transparent_1px_4px)]" />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
