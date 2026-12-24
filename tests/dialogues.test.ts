import { describe, expect, it } from 'vitest';

import { DIALOGUE_COOLDOWN_MS } from '../src/shared/constants';
import {
  APPEARANCE_DIALOGUES,
  canTriggerDialogue,
  DIALOGUES,
  getDialogues,
  pickDialogue,
} from '../src/shared/dialogues';

describe('dialogues 小猫台词', () => {
  it('通用台词保留 3 句且不重复', () => {
    expect(DIALOGUES).toEqual([
      '工作累了就看看我吧，喵～',
      '喵？你在忙什么呀？',
      '记得眨眨眼睛放松一下哦。',
    ]);
    expect(new Set(DIALOGUES).size).toBe(DIALOGUES.length);
  });

  it('三只猫各有 3 句专用台词并与通用台词合并为 6 句', () => {
    expect(APPEARANCE_DIALOGUES.orange).toEqual([
      '今天锻炼肌肉了吗！',
      '咪，强壮！人，也要强壮！',
      '肌肉 ✧ω✧',
    ]);
    expect(APPEARANCE_DIALOGUES.white).toEqual(['加油呀~', '祝你工作顺利~', '保持好心情=^ω^=']);
    expect(APPEARANCE_DIALOGUES.black).toEqual(['开饭了吗？', '吃什么？', '进食=ΦωΦ=']);
    for (const appearance of ['orange', 'white', 'black'] as const) {
      const pool = getDialogues(appearance);
      expect(pool).toHaveLength(6);
      expect(new Set(pool).size).toBe(6);
      expect(pickDialogue(() => 0, appearance)).toBe(DIALOGUES[0]);
      expect(pickDialogue(() => 0.99999, appearance)).toBe(APPEARANCE_DIALOGUES[appearance][2]);
    }
  });

  it('按随机值选择台词并夹紧越界随机数', () => {
    expect(pickDialogue(() => 0)).toBe(DIALOGUES[0]);
    expect(pickDialogue(() => 0.99999)).toBe(DIALOGUES[DIALOGUES.length - 1]);
    expect(DIALOGUES).toContain(pickDialogue(() => 0.42));
    expect(pickDialogue(() => -1)).toBe(DIALOGUES[0]);
    expect(pickDialogue(() => 5)).toBe(DIALOGUES[DIALOGUES.length - 1]);
    expect(pickDialogue(() => Number.NaN)).toBe(DIALOGUES[0]);
  });

  it('点击冷却判断', () => {
    expect(DIALOGUE_COOLDOWN_MS).toBe(2000);
    expect(canTriggerDialogue(null, 1000)).toBe(true);
    expect(canTriggerDialogue(1000, 2999)).toBe(false);
    expect(canTriggerDialogue(1000, 3000)).toBe(true);
    expect(canTriggerDialogue(1000, 3500)).toBe(true);
  });
});
