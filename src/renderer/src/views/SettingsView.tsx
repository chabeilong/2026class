import { Settings } from 'lucide-react';

import { SettingsPanel } from '../components/settings/SettingsPanel';
import { BackButton } from '../components/ui/back-button';

export function SettingsView() {
  return (
    <main className="min-h-screen px-5 pb-28 pt-6 sm:px-8">
      <div className="mx-auto flex max-w-[620px] flex-col gap-5">
        <header className="flex flex-wrap items-center gap-3">
          <BackButton />
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-sunny shadow-sticker-sm">
            <Settings className="h-6 w-6 text-ink" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
              喵时 · 设置
            </h1>
            <p className="mt-1 text-xs font-semibold text-muted">
              调整提醒节奏与小猫的外观行为，让陪伴更合你的习惯。
            </p>
          </div>
        </header>
        <SettingsPanel />
      </div>
    </main>
  );
}
