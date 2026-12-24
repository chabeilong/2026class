import { PET_APPEARANCE_OPTIONS } from '@shared/constants';
import type { PetAppearance } from '@shared/types';
import { Check, X } from 'lucide-react';

import { useSettings } from '../../hooks/use-settings';
import { bridge } from '../../lib/bridge';
import { CatSprite } from '../pet/CatSprite';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

interface AppearanceCardProps {
  onClose: () => void;
}

export function AppearanceCard({ onClose }: AppearanceCardProps) {
  const settings = useSettings();
  const current: PetAppearance = settings?.petAppearance ?? 'orange';

  const handleSelect = (appearance: PetAppearance): void => {
    if (!settings || appearance === current) {
      return;
    }
    void bridge.saveSettings({ ...settings, petAppearance: appearance }).catch((error: unknown) => {
      console.error('[miao] 切换小猫形象失败', error);
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/35 p-4"
      role="presentation"
      onClick={onClose}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="appearance-card-title"
        className="w-full max-w-[620px] p-5"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="appearance-card-title" className="text-lg font-extrabold text-ink">
              形象切换
            </h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              选择你喜欢的小猫形象，点击卡片即可立即切换。
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" aria-hidden="true" />
            关闭
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {PET_APPEARANCE_OPTIONS.map((option) => {
            const selected = option.id === current;
            return (
              <button
                key={option.id}
                type="button"
                aria-label={option.name}
                aria-pressed={selected}
                onClick={() => {
                  handleSelect(option.id);
                }}
                className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 p-3 text-center transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange ${
                  selected
                    ? 'border-ink bg-cream/90 shadow-sticker-sm'
                    : 'border-sand bg-cream/45 hover:border-ink hover:bg-cream/80'
                }`}
              >
                {selected ? (
                  <span className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-mint">
                    <Check className="h-3 w-3 text-ink" aria-hidden="true" strokeWidth={3} />
                  </span>
                ) : null}
                <CatSprite mood="idle" appearance={option.id} className="h-24 w-24" />
                <span className="text-sm font-extrabold text-ink">{option.name}</span>
                <span className="text-[11px] font-semibold text-muted">{option.description}</span>
                {selected ? (
                  <span className="mt-0.5 rounded-full border-2 border-ink bg-paper px-2 py-0.5 text-[10px] font-extrabold text-ink">
                    使用中
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
