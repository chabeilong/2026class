import { DIALOGUE_COOLDOWN_MS } from './constants';
import type { PetAppearance } from './types';

export const DIALOGUES: readonly string[] = [
  '工作累了就看看我吧，喵～',
  '喵？你在忙什么呀？',
  '记得眨眨眼睛放松一下哦。',
];

export const APPEARANCE_DIALOGUES: Record<PetAppearance, readonly string[]> = {
  orange: ['今天锻炼肌肉了吗！', '咪，强壮！人，也要强壮！', '肌肉 ✧ω✧'],
  white: ['加油呀~', '祝你工作顺利~', '保持好心情=^ω^='],
  black: ['开饭了吗？', '吃什么？', '进食=ΦωΦ='],
};

export function getDialogues(appearance?: PetAppearance): readonly string[] {
  if (!appearance) {
    return DIALOGUES;
  }
  return [...DIALOGUES, ...APPEARANCE_DIALOGUES[appearance]];
}

export function pickDialogue(
  random: () => number = Math.random,
  appearance?: PetAppearance,
): string {
  const pool = getDialogues(appearance);
  const value = random();
  const normalized = Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999) : 0;
  const index = Math.floor(normalized * pool.length);
  return pool[index] ?? '喵～';
}

export function canTriggerDialogue(lastTriggerAt: number | null, now: number): boolean {
  if (lastTriggerAt === null) {
    return true;
  }
  return now - lastTriggerAt >= DIALOGUE_COOLDOWN_MS;
}
