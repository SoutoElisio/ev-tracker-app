import type { EvSpread } from '../rules/types';

/** Common competitive spreads offered as one-tap targets. */
export const TARGET_PRESETS: { label: string; spread: Partial<EvSpread> }[] = [
  { label: 'Atk / Spe', spread: { atk: 252, spe: 252, hp: 4 } },
  { label: 'SpA / Spe', spread: { spa: 252, spe: 252, hp: 4 } },
  { label: 'HP / Atk', spread: { hp: 252, atk: 252, spd: 4 } },
  { label: 'HP / SpA', spread: { hp: 252, spa: 252, spd: 4 } },
  { label: 'HP / Def', spread: { hp: 252, def: 252, spd: 4 } },
  { label: 'HP / SpD', spread: { hp: 252, spd: 252, def: 4 } },
  { label: 'Clear', spread: {} },
];
