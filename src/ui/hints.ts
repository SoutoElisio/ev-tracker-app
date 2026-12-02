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

/**
 * How to bring an overshot stat back to its target: enough EV-lowering berries to
 * get at or under it, then +10/+1 items for any shortfall. '' if the stat isn't over.
 */
export function fixOvershootHint(current: number, target: number, stat: Stat, game: GameId): string {
  if (current <= target) return '';
  const berry = items.find((i) => i.games.includes(game) && i.effect.kind === 'reduce' && i.effect.stat === stat);
  if (!berry || berry.effect.kind !== 'reduce') return `no EV-lowering ${STAT_LABELS[stat]} berry in this game`;
  const step = berry.effect.amount;
  const count = Math.ceil((current - target) / step);
  const after = Math.max(0, current - count * step);
  const topUp = finishHint(target - after, stat, game);
  return `${count}× ${berry.name}${topUp ? `, then ${topUp}` : ''}`;
}
