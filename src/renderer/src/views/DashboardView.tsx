import { Cat, Palette, Settings } from 'lucide-react';
import { useState } from 'react';

import { AppearanceCard } from '../components/dashboard/AppearanceCard';
import { HistoryList } from '../components/dashboard/HistoryList';
import { StatCards } from '../components/dashboard/StatCards';
import { WeekChart } from '../components/dashboard/WeekChart';
import { BackButton } from '../components/ui/back-button';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { useHistory } from '../hooks/use-history';
import { useTracker } from '../hooks/use-tracker';
import { bridge } from '../lib/bridge';

export function DashboardView() {
  const snapshot = useTracker();
  const refreshKey = `${snapshot?.todayActiveSeconds ?? 0}:${snapshot?.todayReminderCount ?? 0}`;
  const history = useHistory(refreshKey);
  const paused = snapshot?.paused ?? false;
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  return (
    <main className="min-h-screen px-5 py-6 sm:px-8">
      <div className="mx-auto flex max-w-[860px] flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BackButton />
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-orange shadow-sticker-sm">
              <Cat className="h-7 w-7 text-ink" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
                喵时 · 今天也辛苦啦
              </h1>
              <p className="mt-1 text-xs font-semibold text-muted">
                每一段专注时光，都有小猫陪你一起记录。
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAppearanceOpen(true);
              }}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              形象切换
            </Button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1.5 text-xs font-extrabold shadow-sticker-sm ${
                paused ? 'bg-sand' : 'bg-mint'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${paused ? 'bg-muted' : 'animate-pulse bg-ink'}`}
              />
              {paused ? '已暂停' : '统计中'}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void bridge.openSettings();
              }}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              设置
            </Button>
          </div>
        </header>

        <StatCards snapshot={snapshot} />

        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-ink">本周活跃趋势</h2>
              <p className="mt-0.5 text-xs font-semibold text-muted">
                周一至周日每日活跃时长，今天用橘色高亮。
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full border border-ink bg-orange" />
                今天
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full border border-ink bg-sunny" />
                其他日子
              </span>
            </div>
          </div>
          <WeekChart weekDays={snapshot?.weekDays ?? []} />
        </Card>

        <Card className="p-5">
          <div className="mb-3">
            <h2 className="text-base font-extrabold text-ink">最近 7 天记录</h2>
            <p className="mt-0.5 text-xs font-semibold text-muted">
              每天的活跃时长与小猫提醒次数。
            </p>
          </div>
          <HistoryList history={history} />
        </Card>
      </div>
      {appearanceOpen ? (
        <AppearanceCard
          onClose={() => {
            setAppearanceOpen(false);
          }}
        />
      ) : null}
    </main>
  );
}
