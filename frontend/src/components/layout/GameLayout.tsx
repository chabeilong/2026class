import type { ReactNode } from 'react';

import { NeonButton } from '../ui/NeonButton';
import { StatusChip } from '../ui/StatusChip';

interface GameLayoutProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: ReactNode;
}

/** 游戏页统一外壳：横向长方牌桌（暗木金边 + 紫色绒面 + 桌面纹章）。 */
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
              <h1 className="text-xl font-bold tracking-wide text-[#F5C451]">{title}</h1>
              <StatusChip
                tone="blue"
                pulse
                className="!border-neon-purple/30 !bg-void-950 !text-text-main"
              >
                进行中
              </StatusChip>
            </div>
            <p className="mt-1 text-xs text-text-muted">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border-[10px] border-[#21123d] bg-[#452a79] p-6 shadow-[0_0_0_2px_rgba(240,196,67,0.55),0_0_0_10px_rgba(26,13,48,0.95),inset_0_0_0_2px_rgba(255,255,255,0.05),inset_0_0_70px_rgba(6,2,18,0.85),0_30px_70px_rgba(8,3,26,0.5)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_32%,#6a45a8_0%,#4b2d82_38%,#301a59_72%,#1d1038_100%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-35 [background-image:repeating-linear-gradient(112deg,rgba(255,255,255,0.045)_0_1px,transparent_1px_4px),repeating-linear-gradient(22deg,rgba(0,0,0,0.07)_0_1px,transparent_1px_5px)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_28%,rgba(8,3,24,0.42)_100%)]" />

        <div className="pointer-events-none absolute inset-[6px] rounded-[1.45rem] border border-acid-yellow/25" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5 bg-[radial-gradient(circle,rgba(139,116,214,0.14),transparent_72%)]" />
        <div className="pointer-events-none absolute left-3 top-3 h-2 w-2 rotate-45 bg-acid-yellow/40" />
        <div className="pointer-events-none absolute right-3 top-3 h-2 w-2 rotate-45 bg-acid-yellow/40" />
        <div className="pointer-events-none absolute bottom-3 left-3 h-2 w-2 rotate-45 bg-acid-yellow/40" />
        <div className="pointer-events-none absolute bottom-3 right-3 h-2 w-2 rotate-45 bg-acid-yellow/40" />

        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}
