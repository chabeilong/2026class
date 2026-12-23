import { SpeechBubble } from './SpeechBubble';

interface PetBubbleAreaProps {
  isReminding: boolean;
  dialogueText: string | null;
  reminderMinutes: number;
  onSnooze: () => void;
  onDismiss: () => void;
}

export function PetBubbleArea({
  isReminding,
  dialogueText,
  reminderMinutes,
  onSnooze,
  onDismiss,
}: PetBubbleAreaProps) {
  if (isReminding) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
        <SpeechBubble
          variant="reminder"
          text="喵，该休息一下啦"
          detail={`已经连续活跃 ${reminderMinutes} 分钟啦，起来活动一下眼睛吧～`}
          onSnooze={onSnooze}
          onDismiss={onDismiss}
        />
      </div>
    );
  }
  if (!dialogueText) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
      <SpeechBubble variant="dialogue" text={dialogueText} />
    </div>
  );
}
