import { describe, expect, it } from 'vitest';

import { DIALOGUE_COOLDOWN_MS } from '../src/shared/constants';
import { canTriggerDialogue, DIALOGUES, pickDialogue } from '../src/shared/dialogues';

describe('dialogues 小猫台词', () => {
  it('台词列表非空且不重复', () => {
    expect(DIALOGUES.length).toBeGreaterThanOrEqual(8);
    expect(new Set(DIALOGUES).size).toBe(DIALOGUES.length);
    for (const line of DIALOGUES) {
      expect(line.trim().length).toBeGreaterThan(0);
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
