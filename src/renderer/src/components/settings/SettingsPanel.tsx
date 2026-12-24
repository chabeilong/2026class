import {
  IDLE_RESET_SECONDS_MAX,
  IDLE_RESET_SECONDS_MIN,
  PET_SCALE_MAX,
  PET_SCALE_MIN,
  REMINDER_MINUTES_MAX,
  REMINDER_MINUTES_MIN,
  SNOOZE_MINUTES_MAX,
  SNOOZE_MINUTES_MIN,
} from '@shared/constants';
import { settingsSchema } from '@shared/schemas';
import type { Settings } from '@shared/types';
import {
  BellRing,
  CheckCircle2,
  CircleAlert,
  RotateCcw,
  Save,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useSettings } from '../../hooks/use-settings';
import { bridge } from '../../lib/bridge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { SettingSliderRow } from './SettingSliderRow';
import { SettingSwitchRow } from './SettingSwitchRow';

interface Feedback {
  kind: 'success' | 'error';
  text: string;
}

export function SettingsPanel() {
  const remoteSettings = useSettings();
  const [form, setForm] = useState<Settings | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saving, setSaving] = useState(false);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (remoteSettings) {
      setForm(remoteSettings);
    }
  }, [remoteSettings]);

  useEffect(
    () => () => {
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
      }
    },
    [],
  );

  const showFeedback = (kind: Feedback['kind'], text: string): void => {
    setFeedback({ kind, text });
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      feedbackTimerRef.current = null;
      setFeedback(null);
    }, 2800);
  };

  const patchForm = (patch: Partial<Settings>): void => {
    setForm((previous) => (previous ? { ...previous, ...patch } : previous));
  };

  const handleSave = (): void => {
    if (!form || saving) {
      return;
    }
    const parsed = settingsSchema.safeParse(form);
    if (!parsed.success) {
      showFeedback('error', '有设置项超出允许范围，请检查后再保存。');
      return;
    }
    setSaving(true);
    void bridge
      .saveSettings(parsed.data)
      .then((saved) => {
        setForm(saved);
        showFeedback('success', '设置已保存，小猫会按新节奏提醒你～');
      })
      .catch((error: unknown) => {
        console.error('[miao] 保存设置失败', error);
        showFeedback('error', '保存失败，请稍后再试。');
      })
      .finally(() => {
        setSaving(false);
      });
  };

  const handleReset = (): void => {
    if (saving) {
      return;
    }
    setSaving(true);
    void bridge
      .resetSettings()
      .then((defaults) => {
        setForm(defaults);
        showFeedback('success', '已恢复默认设置');
      })
      .catch((error: unknown) => {
        console.error('[miao] 恢复默认设置失败', error);
        showFeedback('error', '恢复默认失败，请稍后再试。');
      })
      .finally(() => {
        setSaving(false);
      });
  };

  if (!form) {
    return (
      <div className="flex items-center justify-center rounded-[24px] border-2 border-dashed border-sand bg-paper/70 px-6 py-12 text-sm font-bold text-muted">
        正在读取喵时的设置…
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-orange shadow-sticker-sm">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-ink">休息提醒</h2>
              <p className="text-[11px] font-semibold text-muted">
                决定小猫多久提醒你起身休息一次。
              </p>
            </div>
          </div>
          <SettingSliderRow
            label="提醒间隔"
            description="连续活跃达到这个时长后，小猫会举牌提醒你休息。"
            valueText={`${form.reminderMinutes} 分钟`}
            value={form.reminderMinutes}
            min={REMINDER_MINUTES_MIN}
            max={REMINDER_MINUTES_MAX}
            step={5}
            onValueChange={(value) => patchForm({ reminderMinutes: value })}
          />
          <SettingSliderRow
            label="稍后提醒"
            description="点击气泡里的「稍后提醒」后，等待多久再次提醒。"
            valueText={`${form.snoozeMinutes} 分钟`}
            value={form.snoozeMinutes}
            min={SNOOZE_MINUTES_MIN}
            max={SNOOZE_MINUTES_MAX}
            step={1}
            onValueChange={(value) => patchForm({ snoozeMinutes: value })}
          />
        </Card>

        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-mint shadow-sticker-sm">
              <Timer className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-ink">活跃判定</h2>
              <p className="text-[11px] font-semibold text-muted">
                只要屏幕亮着（未锁屏、未休眠、未暂停）就计入活跃时长；离开达到下方时长后连续活跃计时从头开始。
              </p>
            </div>
          </div>
          <SettingSliderRow
            label="离开后重置连续活跃"
            description="离开电脑（空闲）达到该时长后，连续活跃计时会归零；关闭应用期间倒计时不暂停，按真实时间继续扣减。"
            valueText={`${Math.round(form.idleResetSeconds / 60)} 分钟`}
            value={form.idleResetSeconds}
            min={IDLE_RESET_SECONDS_MIN}
            max={IDLE_RESET_SECONDS_MAX}
            step={60}
            onValueChange={(value) => patchForm({ idleResetSeconds: value })}
          />
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-rose shadow-sticker-sm">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-ink">外观与行为</h2>
              <p className="text-[11px] font-semibold text-muted">调整小猫大小与桌面行为。</p>
            </div>
          </div>
          <SettingSliderRow
            label="宠物大小"
            description="调整桌面小猫的缩放比例。"
            valueText={`${form.petScale.toFixed(1)} 倍`}
            value={form.petScale}
            min={PET_SCALE_MIN}
            max={PET_SCALE_MAX}
            step={0.1}
            onValueChange={(value) => patchForm({ petScale: Number(value.toFixed(1)) })}
          />
          <SettingSwitchRow
            id="setting-always-on-top"
            label="始终置顶"
            description="让小猫悬浮在其他窗口上方，方便随时陪伴。"
            checked={form.alwaysOnTop}
            onCheckedChange={(checked) => patchForm({ alwaysOnTop: checked })}
          />
          <SettingSwitchRow
            id="setting-launch-at-login"
            label="开机自启"
            description="登录 Windows 后自动启动喵时（默认开启，打包版生效）。"
            checked={form.launchAtLogin}
            onCheckedChange={(checked) => patchForm({ launchAtLogin: checked })}
          />
          <SettingSwitchRow
            id="setting-sound"
            label="提醒声音"
            description="休息提醒时播放一声轻柔的提示音。"
            checked={form.soundEnabled}
            onCheckedChange={(checked) => patchForm({ soundEnabled: checked })}
          />
          <SettingSwitchRow
            id="setting-paused"
            label="暂停统计"
            description="暂停后不再累计活跃时长，也不会触发休息提醒；恢复时会询问是否继续上次的剩余时间。"
            checked={form.paused}
            onCheckedChange={(checked) => patchForm({ paused: checked })}
          />
        </Card>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-ink bg-cream/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-[600px] flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="md" onClick={handleReset} disabled={saving}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            恢复默认
          </Button>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {feedback ? (
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                  feedback.kind === 'error' ? 'text-red-600' : 'text-green-700'
                }`}
              >
                {feedback.kind === 'error' ? (
                  <CircleAlert className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                {feedback.text}
              </span>
            ) : null}
            <Button variant="primary" size="md" onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? '保存中…' : '保存设置'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
