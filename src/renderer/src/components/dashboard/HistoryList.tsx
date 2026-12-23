import { formatDuration } from '@shared/format';
import type { HistoryDay } from '@shared/types';
import { BellRing } from 'lucide-react';

import { CatSprite } from '../pet/CatSprite';

interface HistoryListProps {
  history: HistoryDay[];
}

function formatDayLabel(dateKey: string, isToday: boolean): string {
  const parts = dateKey.split('-');
  const month = Number(parts[1] ?? 0);
  const day = Number(parts[2] ?? 0);
  const dateLabel = month > 0 && day > 0 ? `${month}月${day}日` : dateKey;
  return isToday ? `今天 · ${dateLabel}` : dateLabel;
}

export function HistoryList({ history }: HistoryListProps) {
  const isEmpty = history.every((item) => item.activeSeconds === 0 && item.reminderCount === 0);

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-sand bg-cream/60 px-6 py-8 text-center">
        <CatSprite mood="idle" className="h-24 w-24" />
        <div>
          <p className="text-sm font-extrabold text-ink">还没有活跃记录</p>
          <p className="mt-1 text-xs font-semibold text-muted">
            和小猫一起开启今天的专注时光吧，喵时会悄悄记下每一段努力。
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-1.5" aria-label="最近 7 天活跃记录">
      {history.map((item) => (
        <li
          key={item.dateKey}
          className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-2xl border-2 px-3 py-2.5 transition hover:-translate-y-0.5 ${
            item.isToday
              ? 'border-ink bg-cream/90 shadow-sticker-sm'
              : 'border-transparent bg-cream/45 hover:border-ink hover:bg-cream/80'
          }`}
        >
          <span className="truncate text-sm font-extrabold text-ink">
            {formatDayLabel(item.dateKey, item.isToday)}
          </span>
          <span className="rounded-full border-2 border-ink bg-paper px-2.5 py-0.5 text-xs font-extrabold text-orange shadow-sticker-sm">
            {formatDuration(item.activeSeconds)}
          </span>
          <span className="inline-flex min-w-[76px] items-center justify-end gap-1 text-xs font-bold text-muted">
            <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
            提醒 {item.reminderCount} 次
          </span>
        </li>
      ))}
    </ul>
  );
}
