import type {
  DoudizhuCard,
  DoudizhuPattern,
  DoudizhuPatternType,
} from '../common/contracts/doudizhu';
import { doudizhuRankValue } from './deck';

export type { DoudizhuPattern, DoudizhuPatternType } from '../common/contracts/doudizhu';

interface RankGroup {
  value: number;
  cards: DoudizhuCard[];
}

const TYPE_ORDER: Record<DoudizhuPatternType, number> = {
  single: 0,
  pair: 1,
  triple: 2,
  'triple-single': 3,
  'triple-pair': 4,
  straight: 5,
  'double-straight': 6,
  plane: 7,
  'plane-single': 8,
  'plane-pair': 9,
  bomb: 10,
  rocket: 11,
};

/** 顺子/连对/飞机只能用 3~A，2 和大小王不能参与 */
const MIN_SEQUENCE_VALUE = 3;
const MAX_SEQUENCE_VALUE = 14;

function groupByRank(cards: readonly DoudizhuCard[]): RankGroup[] {
  const groups = new Map<number, DoudizhuCard[]>();
  for (const card of cards) {
    const value = doudizhuRankValue(card.rank);
    const existing = groups.get(value);
    if (existing) existing.push(card);
    else groups.set(value, [card]);
  }
  return [...groups.entries()]
    .map(([value, cards]) => ({ value, cards }))
    .sort((a, b) => a.value - b.value);
}

function isConsecutive(values: readonly number[]): boolean {
  return values.every((value, index) => {
    if (index === 0) return true;
    const previous = values[index - 1];
    return previous !== undefined && value === previous + 1;
  });
}

function isSequenceValue(value: number): boolean {
  return value >= MIN_SEQUENCE_VALUE && value <= MAX_SEQUENCE_VALUE;
}

function isSequence(groups: readonly RankGroup[]): boolean {
  return (
    groups.every((group) => isSequenceValue(group.value)) &&
    isConsecutive(groups.map((group) => group.value))
  );
}

function makePattern(
  type: DoudizhuPatternType,
  mainRank: number,
  cards: readonly DoudizhuCard[],
): DoudizhuPattern {
  return { type, mainRank, length: cards.length, cards: [...cards] };
}

/** 找出连续三张的主体；返回最长连续段，长度不足 2 视为不是飞机。 */
function findPlaneBody(groups: readonly RankGroup[]): RankGroup[] {
  const triples = groups.filter((group) => group.cards.length >= 3 && isSequenceValue(group.value));
  if (triples.length < 2) return [];

  let best: RankGroup[] = [];
  let current: RankGroup[] = [];
  for (const triple of triples) {
    const previous = current[current.length - 1];
    if (previous === undefined || triple.value === previous.value + 1) {
      current.push(triple);
    } else {
      if (current.length > best.length) best = current;
      current = [triple];
    }
  }
  if (current.length > best.length) best = current;
  return best.length >= 2 ? best : [];
}

function identifyPlane(
  cards: readonly DoudizhuCard[],
  groups: readonly RankGroup[],
): DoudizhuPattern | null {
  const bodyGroups = findPlaneBody(groups);
  if (bodyGroups.length === 0) return null;

  const bodyCards = bodyGroups.flatMap((group) => group.cards.slice(0, 3));
  const bodyIds = new Set(bodyCards.map((card) => card.id));
  const rest = cards.filter((card) => !bodyIds.has(card.id));
  const lastBody = bodyGroups[bodyGroups.length - 1];
  if (lastBody === undefined) return null;
  const mainRank = lastBody.value;
  const bodyCount = bodyGroups.length;

  if (rest.length === 0) {
    return makePattern('plane', mainRank, cards);
  }

  if (rest.length === bodyCount) {
    const restGroups = groupByRank(rest);
    // 翅膀不能是三张或炸弹，避免与主体混淆
    if (restGroups.every((group) => group.cards.length <= 2)) {
      return makePattern('plane-single', mainRank, cards);
    }
  }

  if (rest.length === bodyCount * 2) {
    const restGroups = groupByRank(rest);
    if (restGroups.length === bodyCount && restGroups.every((group) => group.cards.length === 2)) {
      return makePattern('plane-pair', mainRank, cards);
    }
  }

  return null;
}

/** 识别一手牌；不构成合法牌型时返回 null。 */
export function identifyPattern(cards: readonly DoudizhuCard[]): DoudizhuPattern | null {
  if (cards.length === 0) return null;
  const groups = groupByRank(cards);
  const length = cards.length;

  if (length === 2 && groups.length === 2 && groups.every((group) => group.value >= 16)) {
    return makePattern('rocket', 17, cards);
  }

  if (groups.length === 1) {
    const group = groups[0];
    if (group === undefined) return null;
    const count = group.cards.length;
    if (count === 1) return makePattern('single', group.value, cards);
    if (count === 2) return makePattern('pair', group.value, cards);
    if (count === 3) return makePattern('triple', group.value, cards);
    if (count === 4) return makePattern('bomb', group.value, cards);
    return null;
  }

  if (length === 4) {
    const triple = groups.find((group) => group.cards.length === 3);
    if (triple) return makePattern('triple-single', triple.value, cards);
  }

  if (length === 5) {
    const triple = groups.find((group) => group.cards.length === 3);
    const pair = groups.find((group) => group.cards.length === 2);
    if (triple && pair) return makePattern('triple-pair', triple.value, cards);
  }

  if (length >= 5 && groups.every((group) => group.cards.length === 1) && isSequence(groups)) {
    const high = groups[groups.length - 1];
    if (high !== undefined) return makePattern('straight', high.value, cards);
  }

  if (
    length >= 6 &&
    length % 2 === 0 &&
    groups.every((group) => group.cards.length === 2) &&
    isSequence(groups)
  ) {
    const high = groups[groups.length - 1];
    if (high !== undefined) return makePattern('double-straight', high.value, cards);
  }

  return identifyPlane(cards, groups);
}

/** 正数表示 a 大于 b，负数表示小于，0 表示完全相等。 */
export function comparePatterns(a: DoudizhuPattern, b: DoudizhuPattern | null): number {
  if (b === null) return 1;
  if (a.type === 'rocket') return b.type === 'rocket' ? 0 : 1;
  if (b.type === 'rocket') return -1;
  if (a.type === 'bomb' && b.type !== 'bomb') return 1;
  if (b.type === 'bomb' && a.type !== 'bomb') return -1;
  if (a.type !== b.type || a.length !== b.length) return -1;
  return Math.sign(a.mainRank - b.mainRank);
}

/** 自由出牌：优先出最小点数的单张/对子/三张，炸弹与大小王留到后面。 */
export function chooseLeadPattern(hand: readonly DoudizhuCard[]): DoudizhuPattern | null {
  if (hand.length === 0) return null;
  const groups = groupByRank(hand);
  const normal = groups.filter((group) => group.value < 16 && group.cards.length < 4);

  const target = normal[0];
  if (target !== undefined) {
    const cards = target.cards.length >= 3 ? target.cards.slice(0, 3) : target.cards;
    return identifyPattern(cards);
  }

  const bomb = groups.find((group) => group.cards.length === 4);
  if (bomb) return identifyPattern(bomb.cards);

  const first = hand[0];
  return first === undefined ? null : identifyPattern([first]);
}

/** 枚举手牌中所有能压过上家的牌型，按弱到强排序；无上家时返回全部候选。 */
export function enumeratePlays(
  hand: readonly DoudizhuCard[],
  last: DoudizhuPattern | null,
): DoudizhuPattern[] {
  const groups = groupByRank(hand);
  const candidates: DoudizhuPattern[] = [];

  const add = (cards: DoudizhuCard[]): void => {
    const pattern = identifyPattern(cards);
    if (pattern) candidates.push(pattern);
  };

  for (const group of groups) {
    for (const card of group.cards) add([card]);
    if (group.cards.length >= 2) add(group.cards.slice(0, 2));
    if (group.cards.length >= 3) add(group.cards.slice(0, 3));
    if (group.cards.length >= 4) add(group.cards.slice(0, 4));
  }

  const jokers = hand.filter((card) => doudizhuRankValue(card.rank) >= 16);
  if (jokers.length === 2) add(jokers);

  const triples = groups.filter((group) => group.cards.length >= 3);
  for (const triple of triples) {
    for (const card of hand) {
      if (!triple.cards.some((item) => item.id === card.id)) {
        add([...triple.cards.slice(0, 3), card]);
      }
    }
    for (const pair of groups) {
      if (pair.value !== triple.value && pair.cards.length >= 2) {
        add([...triple.cards.slice(0, 3), ...pair.cards.slice(0, 2)]);
      }
    }
  }

  const singleGroups = groups.filter((group) => isSequenceValue(group.value));
  for (let start = 0; start < singleGroups.length; start += 1) {
    for (let end = start + 4; end < singleGroups.length; end += 1) {
      const sequence = singleGroups.slice(start, end + 1);
      if (!isConsecutive(sequence.map((group) => group.value))) break;
      add(sequence.flatMap((group) => group.cards.slice(0, 1)));
    }
  }

  const pairGroups = groups.filter(
    (group) => group.cards.length >= 2 && isSequenceValue(group.value),
  );
  for (let start = 0; start < pairGroups.length; start += 1) {
    for (let end = start + 2; end < pairGroups.length; end += 1) {
      const sequence = pairGroups.slice(start, end + 1);
      if (!isConsecutive(sequence.map((group) => group.value))) break;
      add(sequence.flatMap((group) => group.cards.slice(0, 2)));
    }
  }

  const planeGroups = groups.filter(
    (group) => group.cards.length >= 3 && isSequenceValue(group.value),
  );
  for (let start = 0; start < planeGroups.length; start += 1) {
    for (let end = start + 1; end < planeGroups.length; end += 1) {
      const sequence = planeGroups.slice(start, end + 1);
      if (!isConsecutive(sequence.map((group) => group.value))) break;
      const body = sequence.flatMap((group) => group.cards.slice(0, 3));
      const bodyIds = new Set(body.map((card) => card.id));
      const rest = hand.filter((card) => !bodyIds.has(card.id));
      const bodyCount = sequence.length;

      add(body);

      if (rest.length >= bodyCount) {
        add([...body, ...rest.slice(0, bodyCount)]);
      }

      const restPairs = groupByRank(rest).filter((group) => group.cards.length >= 2);
      if (restPairs.length >= bodyCount) {
        add([
          ...body,
          ...restPairs.slice(0, bodyCount).flatMap((group) => group.cards.slice(0, 2)),
        ]);
      }
    }
  }

  const unique = new Map<string, DoudizhuPattern>();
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
