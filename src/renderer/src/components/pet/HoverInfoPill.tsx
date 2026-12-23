interface HoverInfoPillProps {
  visible: boolean;
  todayLabel: string;
  countdownText: string;
  paused: boolean;
}

export function HoverInfoPill({ visible, todayLabel, countdownText, paused }: HoverInfoPillProps) {
  if (!visible) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-ink bg-paper/95 px-3 py-1 text-[10px] font-bold shadow-sticker-sm">
      <span className="text-orange">今日活跃 {todayLabel}</span>
      <span className="mx-1 text-muted">·</span>
      <span>{paused ? '统计已暂停' : `距休息 ${countdownText}`}</span>
    </div>
  );
}
