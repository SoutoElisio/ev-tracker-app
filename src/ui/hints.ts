import { items } from '../data';
import { STAT_LABELS, type GameId, type Stat } from '../rules/types';

/**
 * How to add the last few EVs exactly, using only items this game has:
 * +10 items (vitamins, mochi) for the tens and +1 feathers for the rest.
 */
export function finishHint(leftover: number, stat: Stat, game: GameId): string {
  if (leftover <= 0) return '';
  const forStat = items.filter((i) => i.games.includes(game) && i.effect.kind === 'add' && i.effect.stat === stat);
  const amount = (n: number) => forStat.find((i) => i.effect.kind === 'add' && i.effect.amount === n);
  const plusTen = amount(10);
  const plusOne = amount(1);
  const tens = plusTen ? Math.floor(leftover / 10) : 0;
  const ones = leftover - tens * 10;
  if (ones > 0 && !plusOne) {
    return `a Pokémon that gives less ${STAT_LABELS[stat]} (this game has no +1 ${STAT_LABELS[stat]} item)`;
  }
  return [tens ? `${tens}× ${plusTen!.name}` : '', ones ? `${ones}× ${plusOne!.name}` : ''].filter(Boolean).join(' + ');
}
