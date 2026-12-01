import { STATS, spreadTotal, type EvSpread, type GameRules } from './types';

/**
 * Adds a gain to the current EVs, stat by stat in game order (HP first),
 * clamping each stat at `perStatLimit` and the whole spread at the total cap.
 */
export function addEvs(
  current: EvSpread,
  gain: EvSpread,
  rules: Pick<GameRules, 'perStatCap' | 'totalCap'>,
  perStatLimit: number = rules.perStatCap,
): EvSpread {
  const next = { ...current };
  let total = spreadTotal(next);
  for (const s of STATS) {
    const room = Math.min(perStatLimit - next[s], rules.totalCap - total);
    const add = Math.max(0, Math.min(gain[s], room));
    next[s] += add;
    total += add;
  }
  return next;
}

/** Lowers EVs, never below 0. */
export function subtractEvs(current: EvSpread, loss: EvSpread): EvSpread {
  const next = { ...current };
  for (const s of STATS) next[s] = Math.max(0, next[s] - loss[s]);
  return next;
}
