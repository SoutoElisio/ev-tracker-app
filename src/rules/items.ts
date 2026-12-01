import { addEvs, subtractEvs } from './caps';
import { emptySpread, type EvSpread, type GameRules, type ItemEffect } from './types';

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
