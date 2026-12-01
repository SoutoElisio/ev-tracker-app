import { emptySpread, type EvSpread, type GameRules, type RulesById } from '../src/rules/types';

const base = { perStatCap: 252, totalCap: 510, powerItemBonus: 8, addItemCap: 252, benchedGainFull: true };

export const RULES: RulesById = {
  swsh: { ...base, id: 'swsh', name: 'Sword/Shield', gen: 8, pokerus: true, machoBrace: true },
  bdsp: { ...base, id: 'bdsp', name: 'BDSP', gen: 8, pokerus: true, machoBrace: true },
  sv: { ...base, id: 'sv', name: 'Scarlet/Violet', gen: 9, pokerus: false, machoBrace: false },
};

export const SWSH: GameRules = RULES.swsh;
export const SV: GameRules = RULES.sv;

export function spread(partial: Partial<EvSpread>): EvSpread {
  return { ...emptySpread(), ...partial };
}
