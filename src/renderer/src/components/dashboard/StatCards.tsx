import { formatDuration } from '@shared/format';
import type { TrackerSnapshot } from '@shared/types';
import { BellRing, CalendarDays, Clock, Flame } from 'lucide-react';
import type { ReactNode } from 'react';

interface StatCardsProps {
  snapshot: TrackerSnapshot | null;
}

interface StatCardConfig {
  id: string;
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  accentClass: string;
}

export function StatCards({ snapshot }: StatCardsProps) {
  const cards: StatCardConfig[] = [
    {
      id: 'today',
      label: '今日活跃时长',
      value: formatDuration(snapshot?.todayActiveSeconds ?? 0),
      hint: '今天与小猫一起度过的专注时光',
      icon: <Clock className="h-5 w-5" aria-hidden="true" />,
      accentClass: 'bg-orange',
    },
    {
      id: 'week',
      label: '本周累计',
      value: formatDuration(snapshot?.weekActiveSeconds ?? 0),
      hint: '周一至周日累计活跃时长',
      icon: <CalendarDays className="h-5 w-5" aria-hidden="true" />,
      accentClass: 'bg-sunny',
    },
    {
      id: 'continuous',
      label: '当前连续活跃',
      value: formatDuration(snapshot?.continuousActiveSeconds ?? 0),
      hint: '记得适时起身活动一下眼睛',
      icon: <Flame className="h-5 w-5" aria-hidden="true" />,
      accentClass: 'bg-rose',
    },
    {
      id: 'reminders',
      label: '今日提醒次数',
      value: `${snapshot?.todayReminderCount ?? 0} 次`,
      hint: '小猫提醒你休息的次数',
      icon: <BellRing className="h-5 w-5" aria-hidden="true" />,
      accentClass: 'bg-mint',
    },
  ];

  return (
    <section aria-label="核心数据" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.id}
          className="group rounded-[22px] border-2 border-ink bg-paper p-4 shadow-sticker transition hover:-translate-y-1"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-muted">{card.label}</p>
            <span
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink text-ink shadow-sticker-sm transition group-hover:rotate-3 ${card.accentClass}`}
            >
              {card.icon}
            </span>
          </div>
          <p className="mt-3 text-[22px] font-extrabold leading-none tracking-tight text-ink">
            {card.value}
          </p>
          <p className="mt-2 text-[11px] font-semibold leading-relaxed text-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}
