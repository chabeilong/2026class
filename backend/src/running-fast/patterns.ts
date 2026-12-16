import { rankValue } from '../common/cards/deck';
import type { Card } from '../common/contracts/card';
import type { CardPattern, PatternType } from '../common/contracts/running-fast';

export type { CardPattern, PatternType } from '../common/contracts/running-fast';

interface RankGroup {
  value: number;
  cards: Card[];
}

const TYPE_ORDER: Record<PatternType, number> = {
  single: 0,
  pair: 1,
  triple: 2,
  'triple-single': 3,
  straight: 4,
  'double-straight': 5,
  bomb: 6,
};

function groupByRank(cards: readonly Card[]): RankGroup[] {
  const groups = new Map<number, Card[]>();
  for (const card of cards) {
    const value = rankValue(card.rank);
    const existing = groups.get(value);
    if (existing) existing.push(card);
    else groups.set(value, [card]);
  }
  return [...groups.entries()]
    .map(([value, group]) => ({ value, cards: group }))
    .sort((a, b) => a.value - b.value);
}

function isConsecutive(values: readonly number[]): boolean {
  return values.every((value, index) => {
    if (index === 0) return true;
    const previous = values[index - 1];
    return previous !== undefined && value === previous + 1;
  });
}

/** 返回顺子的最大点数；A 可作为 1 参与 A2345。 */
function straightHigh(values: readonly number[]): number | null {
  const unique = [...new Set(values)].sort((a, b) => a - b);
  if (unique.length < 5) return null;

  const candidates = [unique];
  if (unique.includes(14)) {
    candidates.push([...unique.filter((value) => value !== 14), 1].sort((a, b) => a - b));
  }

  for (const candidate of candidates) {
    if (candidate.length >= 5 && isConsecutive(candidate)) {
      const high = candidate[candidate.length - 1];
      if (high !== undefined) return high;
    }
  }
  return null;
}

export function identifyPattern(cards: readonly Card[]): CardPattern | null {
  if (cards.length === 0) return null;
  const groups = groupByRank(cards);

  if (groups.length === 1) {
    const group = groups[0];
    if (group === undefined) return null;
    const type: PatternType | null =
      group.cards.length === 1
        ? 'single'
        : group.cards.length === 2
          ? 'pair'
          : group.cards.length === 3
            ? 'triple'
            : group.cards.length === 4
              ? 'bomb'
              : null;
    if (type === null) return null;
    return { type, mainRank: group.value, length: cards.length, cards: [...cards] };
  }

  if (cards.length === 4 && groups.length === 2) {
    const triple = groups.find((group) => group.cards.length === 3);
    if (triple) {
      return {
        type: 'triple-single',
        mainRank: triple.value,
        length: 4,
        cards: [...cards],
      };
    }
  }

  if (groups.every((group) => group.cards.length === 1)) {
    const high = straightHigh(cards.map((card) => rankValue(card.rank)));
    if (high !== null) {
      return { type: 'straight', mainRank: high, length: cards.length, cards: [...cards] };
    }
  }

  if (
    cards.length >= 6 &&
    cards.length % 2 === 0 &&
    groups.every((group) => group.cards.length === 2)
  ) {
    const values = groups.map((group) => group.value);
    const high = values[values.length - 1];
    // 规则文档 §2：2 可以进顺子，但不参与连对；A 同样不参与连对
    const hasTwo = values.includes(2);
    const hasAce = values.includes(14);
    if (high !== undefined && !hasTwo && !hasAce && isConsecutive(values)) {
      return {
        type: 'double-straight',
        mainRank: high,
        length: cards.length,
        cards: [...cards],
      };
    }
  }

  return null;
}

/** 正数表示 a 大于 b，负数表示小于，0 表示完全相等。 */
export function comparePatterns(a: CardPattern, b: CardPattern | null): number {
  if (b === null) return 1;
  if (a.type === 'bomb' && b.type !== 'bomb') return 1;
  if (b.type === 'bomb' && a.type !== 'bomb') return -1;
  if (a.type !== b.type || a.length !== b.length) return -1;
  return Math.sign(a.mainRank - b.mainRank);
}

/** 枚举手牌中能压过上家的所有牌型，结果按「弱到强」排序，供电脑玩家选择。 */
export function enumeratePlays(hand: readonly Card[], last: CardPattern | null): CardPattern[] {
  const groups = groupByRank(hand);
  const candidates: CardPattern[] = [];

  const add = (cards: Card[]): void => {
    const pattern = identifyPattern(cards);
    if (pattern) candidates.push(pattern);
  };

  for (const group of groups) {
    for (const card of group.cards) add([card]);
    if (group.cards.length >= 2) add(group.cards.slice(0, 2));
    if (group.cards.length >= 3) add(group.cards.slice(0, 3));
    if (group.cards.length >= 4) add(group.cards.slice(0, 4));
  }

  for (const group of groups) {
    if (group.cards.length < 3) continue;
    for (const card of hand) {
      if (!group.cards.some((item) => item.id === card.id)) {
        add([...group.cards.slice(0, 3), card]);
      }
    }
  }

  const values = [...new Set(hand.map((card) => rankValue(card.rank)))].sort((a, b) => a - b);
  for (let start = 0; start < values.length; start += 1) {
    for (let end = start + 4; end < values.length; end += 1) {
      const sequence = values.slice(start, end + 1);
      if (!isConsecutive(sequence)) continue;
      const cards = sequence
        .map((value) => hand.find((card) => rankValue(card.rank) === value))
        .filter((card): card is Card => card !== undefined);
      if (cards.length === sequence.length) add(cards);
    }
  }

  // A2345 在数值序列里是 [2,3,4,5,14]，普通连续判断识别不到，单独补一手。
  if ([14, 2, 3, 4, 5].every((value) => values.includes(value))) {
    const cards = [14, 2, 3, 4, 5]
      .map((value) => hand.find((card) => rankValue(card.rank) === value))
      .filter((card): card is Card => card !== undefined);
    if (cards.length === 5) add(cards);
  }

  const pairGroups = groups.filter((group) => group.cards.length >= 2 && group.value !== 14);
  for (let start = 0; start < pairGroups.length; start += 1) {
    for (let end = start + 2; end < pairGroups.length; end += 1) {
      const sequence = pairGroups.slice(start, end + 1).map((group) => group.value);
      if (isConsecutive(sequence)) {
        add(
          sequence.flatMap((value) =>
            pairGroups.find((group) => group.value === value)!.cards.slice(0, 2),
          ),
        );
      }
    }
  }

  const unique = new Map<string, CardPattern>();
  for (const pattern of candidates) {
    if (comparePatterns(pattern, last) <= 0) continue;
    const key = `${pattern.type}:${pattern.mainRank}:${pattern.length}`;
    if (!unique.has(key)) unique.set(key, pattern);
  }

  return [...unique.values()].sort(
    (a, b) =>
      TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.mainRank - b.mainRank || a.length - b.length,
  );
}
