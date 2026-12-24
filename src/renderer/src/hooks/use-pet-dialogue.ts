import { canTriggerDialogue, pickDialogue } from '@shared/dialogues';
import type { Settings } from '@shared/types';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface PetDialogueState {
  dialogue: string | null;
  happy: boolean;
  trigger: () => void;
}

const DIALOGUE_VISIBLE_MS = 3200;
const HAPPY_VISIBLE_MS = 1600;

export function usePetDialogue(
  settings?: Pick<Settings, 'petAppearance'> | null,
): PetDialogueState {
  const [dialogue, setDialogue] = useState<string | null>(null);
  const [happy, setHappy] = useState(false);
  const lastTriggerAtRef = useRef<number | null>(null);
  const dialogueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const happyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appearance = settings?.petAppearance;

  const trigger = useCallback(() => {
    const now = Date.now();
    if (!canTriggerDialogue(lastTriggerAtRef.current, now)) {
      return;
    }
    lastTriggerAtRef.current = now;
    setDialogue(pickDialogue(Math.random, appearance));
    setHappy(true);

    if (dialogueTimerRef.current !== null) {
      clearTimeout(dialogueTimerRef.current);
    }
    dialogueTimerRef.current = setTimeout(() => {
      dialogueTimerRef.current = null;
      setDialogue(null);
    }, DIALOGUE_VISIBLE_MS);

    if (happyTimerRef.current !== null) {
      clearTimeout(happyTimerRef.current);
    }
    happyTimerRef.current = setTimeout(() => {
      happyTimerRef.current = null;
      setHappy(false);
    }, HAPPY_VISIBLE_MS);
  }, [appearance]);

  useEffect(
    () => () => {
      if (dialogueTimerRef.current !== null) {
        clearTimeout(dialogueTimerRef.current);
      }
      if (happyTimerRef.current !== null) {
        clearTimeout(happyTimerRef.current);
      }
    },
    [],
  );

  return { dialogue, happy, trigger };
}
