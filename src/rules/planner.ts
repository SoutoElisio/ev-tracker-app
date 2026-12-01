import { STATS, type EvSpread, type Stat } from './types';

/** EVs still missing per stat to reach the target (never negative). */
export function remaining(current: EvSpread, target: EvSpread): EvSpread {
  const out = { ...current };
  for (const s of STATS) out[s] = Math.max(0, target[s] - current[s]);
  return out;
}

export interface KoPlan {
  /** KOs needed for each stat this species trains and that is still short of target. */
  perStat: { stat: Stat; remaining: number; kos: number }[];
  /** Stats this species would push past their target (wasted EVs). */
  overshoot: Stat[];
}

/** How many KOs of a species (at the given per-KO gain) each stat still needs. */
export function planKos(current: EvSpread, target: EvSpread, perKo: EvSpread): KoPlan {
  const rem = remaining(current, target);
  const perStat: KoPlan['perStat'] = [];
  const overshoot: Stat[] = [];
  for (const s of STATS) {
    if (perKo[s] <= 0) continue;
    if (rem[s] > 0) perStat.push({ stat: s, remaining: rem[s], kos: Math.ceil(rem[s] / perKo[s]) });
    else overshoot.push(s);
  }
  return { perStat, overshoot };
}
