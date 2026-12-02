import { addEvs, subtractEvs } from './caps';
import { STATS, emptySpread, type EvSpread, type GameRules, type ItemEffect } from './types';

/** Applies one use of an EV item. Items ignore Power items, Macho Brace and Pokérus. */
export function applyItem(current: EvSpread, effect: ItemEffect, rules: GameRules): EvSpread {
  switch (effect.kind) {
    case 'add': {
      const gain = emptySpread();
      gain[effect.stat] = effect.amount;
      return addEvs(current, gain, rules, Math.min(rules.addItemCap, rules.perStatCap));
    }
    case 'reduce': {
      const loss = emptySpread();
      loss[effect.stat] = effect.amount;
      return subtractEvs(current, loss);
    }
    case 'reset':
      return emptySpread();
  }
}

/**
 * Applies an item up to `count` times, stopping at the first use that would change
 * nothing: in the games such an item "won't have any effect" and isn't consumed.
 */
export function applyItemTimes(current: EvSpread, effect: ItemEffect, rules: GameRules, count: number): { after: EvSpread; used: number } {
  let after = current;
  let used = 0;
  for (let i = 0; i < count; i++) {
    const next = applyItem(after, effect, rules);
    if (STATS.every((s) => next[s] === after[s])) break;
    after = next;
    used++;
  }
  return { after, used };
}
