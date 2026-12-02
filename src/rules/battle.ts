import { POWER_ITEM_STAT, STATS, emptySpread, type EvSpread, type GameRules, type MemberSnapshot, type Stat } from './types';

/** How one stat's per-KO gain is built: (base + Power item) x Macho Brace x Pokérus. */
export interface KoStep {
  stat: Stat;
  base: number;
  /** Power item bonus added to this stat (0 if none). */
  power: number;
  machoBrace: boolean;
  pokerus: boolean;
  total: number;
}

/**
 * Per-stat breakdown of the EVs one party member earns from one KO, before caps.
 * Macho Brace and Pokérus only count in games where they exist. Stats that gain nothing are left out.
 */
export function koBreakdown(yieldSpread: EvSpread, member: Omit<MemberSnapshot, 'monId'>, rules: GameRules): KoStep[] {
  const machoBrace = member.heldItem === 'macho-brace' && rules.machoBrace;
  const pokerus = member.pokerus && rules.pokerus;
  const powerStat = POWER_ITEM_STAT[member.heldItem];
  return STATS.map((stat) => {
    const base = yieldSpread[stat];
    const power = stat === powerStat ? rules.powerItemBonus : 0;
    const total = (base + power) * (machoBrace ? 2 : 1) * (pokerus ? 2 : 1);
    return { stat, base, power, machoBrace, pokerus, total };
  }).filter((s) => s.total > 0);
}

/** EVs one party member earns from one KO, before caps. */
export function koGain(yieldSpread: EvSpread, member: Omit<MemberSnapshot, 'monId'>, rules: GameRules): EvSpread {
  const gain = emptySpread();
  for (const step of koBreakdown(yieldSpread, member, rules)) gain[step.stat] = step.total;
  return gain;
}
