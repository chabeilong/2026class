import { DIALOGUE_COOLDOWN_MS } from './constants';

export const DIALOGUES: readonly string[] = [
  '喵～今天也要加油呀！',
  '摸我干嘛，快去学习啦～',
  '喵呜，喝口水休息一下吧。',
  '你点我一下，我就开心一下！',
  '今天也要元气满满哦！',
  '学习累了就看看我吧，喵～',
  '别划水啦，我都看见啦！',
  '喵？你在忙什么呀？',
  '我在这儿陪着你呢～',
  '记得眨眨眼睛放松一下哦。',
  '作业写完记得来找我玩！',
  '喵喵喵～我是一只快乐的小猫。',
];

export function pickDialogue(random: () => number = Math.random): string {
  const value = random();
  const normalized = Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999) : 0;
  const index = Math.floor(normalized * DIALOGUES.length);
  return DIALOGUES[index] ?? '喵～';
}

export function canTriggerDialogue(lastTriggerAt: number | null, now: number): boolean {
  if (lastTriggerAt === null) {
    return true;
  }
  return now - lastTriggerAt >= DIALOGUE_COOLDOWN_MS;
}
