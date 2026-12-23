interface SpeechBubbleProps {
  variant: 'dialogue' | 'reminder';
  text: string;
  detail?: string;
  onSnooze?: () => void;
  onDismiss?: () => void;
}

const BUTTON_CLASS =
  'rounded-full border-2 border-ink px-3 py-1.5 text-[12px] font-extrabold text-ink shadow-sticker-sm transition hover:-translate-y-0.5 active:translate-x-[1px] active:translate-y-[1px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange';

export function SpeechBubble({ variant, text, detail, onSnooze, onDismiss }: SpeechBubbleProps) {
  const isReminder = variant === 'reminder';

  return (
    <div
      data-pet-hit={isReminder ? 'true' : undefined}
      className={`relative w-[286px] max-w-[calc(100vw-24px)] rounded-2xl border-2 border-ink px-4 py-3 text-center shadow-sticker animate-pet-bounce-in ${
        isReminder ? 'pointer-events-auto bg-paper' : 'pointer-events-none bg-cream/95'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-1/2 top-full -mt-[9px] h-4 w-4 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-ink ${
          isReminder ? 'bg-paper' : 'bg-cream'
        }`}
      />
      <p className="text-[14px] font-extrabold leading-snug text-ink">{text}</p>
      {detail ? <p className="mt-1 text-[11px] font-semibold text-muted">{detail}</p> : null}
      {isReminder ? (
        <div className="mt-3 flex items-center justify-center gap-2">
          <button type="button" onClick={onSnooze} className={`${BUTTON_CLASS} bg-sunny`}>
            稍后提醒
          </button>
          <button type="button" onClick={onDismiss} className={`${BUTTON_CLASS} bg-mint`}>
            知道啦
          </button>
        </div>
      ) : null}
    </div>
  );
}
