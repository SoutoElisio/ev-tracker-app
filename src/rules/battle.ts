import { POWER_ITEM_STAT, STATS, type EvSpread, type GameRules, type MemberSnapshot } from './types';

/**
 * EVs one party member earns from one KO, before caps:
 * (base yield + Power item bonus) x Macho Brace x Pokérus.
 * Macho Brace and Pokérus only count in games where they exist.
 */
export function koGain(yieldSpread: EvSpread, member: Omit<MemberSnapshot, 'monId'>, rules: GameRules): EvSpread {
  const machoBrace = member.heldItem === 'macho-brace' && rules.machoBrace ? 2 : 1;
  const pokerus = member.pokerus && rules.pokerus ? 2 : 1;
  const powerStat = POWER_ITEM_STAT[member.heldItem];
  const gain = { ...yieldSpread };
  for (const s of STATS) {
    const bonus = s === powerStat ? rules.powerItemBonus : 0;
    gain[s] = (yieldSpread[s] + bonus) * machoBrace * pokerus;
  }
  return gain;
}
