import { DEFAULT_SETTINGS } from '@shared/constants';
import { formatCountdown, formatDuration } from '@shared/format';
import { useEffect, useRef, useState } from 'react';

import type { PetMood } from '../components/pet/CatSprite';
import { HoverInfoPill } from '../components/pet/HoverInfoPill';
import { PetBubbleArea } from '../components/pet/PetBubbleArea';
import { PetCatButton } from '../components/pet/PetCatButton';
import { ProgressRing } from '../components/pet/ProgressRing';
import { usePetDialogue } from '../hooks/use-pet-dialogue';
import { usePetDrag } from '../hooks/use-pet-drag';
import { useSettings } from '../hooks/use-settings';
import { useTracker } from '../hooks/use-tracker';
import { bridge } from '../lib/bridge';
import { playReminderChime } from '../lib/sound';

function resolvePetMood(isReminding: boolean, happy: boolean, sleepy: boolean): PetMood {
  if (isReminding) {
    return 'reminding';
  }
  if (happy) {
    return 'happy';
  }
  if (sleepy) {
    return 'sleepy';
  }
  return 'idle';
}

function openDashboard(): void {
  void bridge.openDashboard();
}

const ignoreClick = (): void => undefined;

export function PetView() {
  const snapshot = useTracker();
  const settings = useSettings();
  const dialogue = usePetDialogue(settings);
  const [hovered, setHovered] = useState(false);
  const wasRemindingRef = useRef(false);

  const isReminding = snapshot?.petState === 'reminding';
  const isSleepy = snapshot?.petState === 'sleepy';
  const paused = snapshot?.paused ?? false;
  const reminderMinutes = settings?.reminderMinutes ?? DEFAULT_SETTINGS.reminderMinutes;
  const totalReminderSeconds = Math.max(1, reminderMinutes * 60);
  const nextReminderInSeconds = snapshot?.nextReminderInSeconds ?? totalReminderSeconds;
  const progress = Math.min(1, Math.max(0, nextReminderInSeconds / totalReminderSeconds));
  const countdownText = formatCountdown(nextReminderInSeconds);
  const todayActiveSeconds = snapshot?.todayActiveSeconds ?? 0;
  const petScale = settings?.petScale ?? 1;
  const appearance = settings?.petAppearance ?? DEFAULT_SETTINGS.petAppearance;
  const mood = resolvePetMood(isReminding, dialogue.happy, isSleepy);

  const { dragging, handlers } = usePetDrag({
    onSingleClick: dialogue.trigger,
    onDoubleClick: openDashboard,
  });
  const { dragging: ringDragging, handlers: ringHandlers } = usePetDrag({
    onSingleClick: ignoreClick,
    onDoubleClick: ignoreClick,
    clicksEnabled: false,
  });

  useEffect(() => {
    const isRemindingNow = snapshot?.petState === 'reminding';
    if (isRemindingNow && !wasRemindingRef.current && settings?.soundEnabled !== false) {
      playReminderChime();
    }
    wasRemindingRef.current = isRemindingNow;
  }, [snapshot?.petState, settings?.soundEnabled]);

  useEffect(() => {
    let lastIgnored: boolean | null = null;
    const handlePointerMove = (event: PointerEvent): void => {
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const isHit = target instanceof Element && target.closest('[data-pet-hit="true"]') !== null;
      const shouldIgnore = !isHit;
      if (shouldIgnore !== lastIgnored) {
        lastIgnored = shouldIgnore;
        void bridge.setIgnoreMouseEvents(shouldIgnore);
      }
    };
    window.addEventListener('pointermove', handlePointerMove);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  const handleSnooze = (): void => {
    void bridge.snoozeReminder().catch((error: unknown) => {
      console.error('[miao] 稍后提醒失败', error);
    });
  };

  const handleDismiss = (): void => {
    void bridge.dismissReminder().catch((error: unknown) => {
      console.error('[miao] 关闭提醒失败', error);
    });
  };

  const hasBubble = isReminding || dialogue.dialogue !== null;
  const showHoverInfo = hovered && !dragging && !hasBubble;

  return (
    <main className="relative flex h-screen w-screen select-none flex-col items-center justify-end overflow-hidden pb-2">
      <PetBubbleArea
        isReminding={isReminding}
        dialogueText={dialogue.dialogue}
        reminderMinutes={reminderMinutes}
        onSnooze={handleSnooze}
        onDismiss={handleDismiss}
      />

      <div
        className="relative z-10 flex flex-col items-center"
        style={{ transform: `scale(${petScale})`, transformOrigin: 'bottom center' }}
      >
        <div className="relative">
          <PetCatButton
            mood={mood}
            appearance={appearance}
            dragging={dragging}
            handlers={handlers}
            onHoverChange={setHovered}
          />
          <HoverInfoPill
            visible={showHoverInfo}
            countdownText={countdownText}
            paused={paused}
            todayLabel={formatDuration(todayActiveSeconds)}
          />
        </div>

        <ProgressRing
          progress={progress}
          countdown={countdownText}
          paused={paused}
          handlers={ringHandlers}
          dragging={ringDragging}
        />
      </div>
    </main>
  );
}
