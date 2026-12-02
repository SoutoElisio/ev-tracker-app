import { STATS, spreadTotal, type EvSpread, type Stat } from './types';

/** EVs still missing per stat to reach the target (never negative). */
export function remaining(current: EvSpread, target: EvSpread): EvSpread {
  const out = { ...current };
  for (const s of STATS) out[s] = Math.max(0, target[s] - current[s]);
  return out;
}

export interface StatPlan {
  stat: Stat;
  remaining: number;
  perKo: number;
  /** KOs needed to reach the target (the last one may overshoot). */
  kos: number;
  /** KOs that stay at or under the target. */
  safeKos: number;
  /** EVs still missing after `safeKos` KOs; finish these with +1 items. */
  leftover: number;
  /** EVs past the target if all `kos` are taken (0 when the per-stat cap absorbs it). */
  overshootBy: number;
}

export interface KoPlan {
  /** Stats this species trains that are still short of target. */
  perStat: StatPlan[];
  /** Stats this species would push past their target (wasted EVs); stats already at the cap are left out. */
  overshoot: Stat[];
}

/** How many KOs of a species (at the given per-KO gain) each stat still needs, and where it would overshoot. */
export function planKos(current: EvSpread, target: EvSpread, perKo: EvSpread, perStatCap = 252): KoPlan {
  const rem = remaining(current, target);
  const perStat: StatPlan[] = [];
  const overshoot: Stat[] = [];
  for (const s of STATS) {
    const gain = perKo[s];
    if (gain <= 0) continue;
    if (rem[s] > 0) {
      const kos = Math.ceil(rem[s] / gain);
      const safeKos = Math.floor(rem[s] / gain);
      const reached = Math.min(current[s] + kos * gain, perStatCap);
      perStat.push({
        stat: s,
        remaining: rem[s],
        perKo: gain,
        kos,
        safeKos,
        leftover: rem[s] - safeKos * gain,
        overshootBy: Math.max(0, reached - target[s]),
      });
    } else if (current[s] < perStatCap) {
      overshoot.push(s);
    }
  }
  return { perStat, overshoot };
}

/**
 * Stats a logged battle pushes past the member's target, and by how much.
 * Only for members that have a target; gains the per-stat cap absorbed are not counted.
 */
export function overshootAfter(before: EvSpread, after: EvSpread, target: EvSpread): { stat: Stat; by: number }[] {
  if (spreadTotal(target) === 0) return [];
  return STATS.flatMap((s) => {
    const by = after[s] - Math.max(target[s], before[s]);
    return after[s] > before[s] && by > 0 ? [{ stat: s, by }] : [];
  });
}

export type StatStatus = 'none' | 'short' | 'done' | 'over';

/**
 * Where a stat stands against its target. When the Pokémon has any target, an
 * untargeted stat (target 0) holding EVs counts as over: those EVs are wasted.
 */
export function statStatus(current: number, target: number, hasTarget: boolean): StatStatus {
  if (!hasTarget) return 'none';
  if (current > target) return 'over';
  if (target > 0 && current === target) return 'done';
  return target > 0 ? 'short' : 'none';
}
