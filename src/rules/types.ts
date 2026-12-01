export const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type Stat = (typeof STATS)[number];
export type EvSpread = Record<Stat, number>;

export const STAT_LABELS: Record<Stat, string> = {
  hp: 'HP',
  atk: 'Atk',
  def: 'Def',
  spa: 'SpA',
  spd: 'SpD',
  spe: 'Spe',
};

export function emptySpread(): EvSpread {
  return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

export function spreadTotal(s: EvSpread): number {
  return STATS.reduce((sum, k) => sum + s[k], 0);
}

export const GAME_IDS = ['swsh', 'bdsp', 'sv'] as const;
export type GameId = (typeof GAME_IDS)[number];

/** Flattened game rules the engine works with. Built from data/games.json. */
export interface GameRules {
  id: GameId;
  name: string;
  gen: 8 | 9;
  perStatCap: number;
  totalCap: number;
  /** Extra EVs a Power item adds to its stat per KO. */
  powerItemBonus: number;
  /** Per-stat ceiling for EV-raising items (vitamins, feathers, mochi). */
  addItemCap: number;
  pokerus: boolean;
  machoBrace: boolean;
  /** Party members that did not battle still get the full yield and their own modifiers. */
  benchedGainFull: boolean;
}

export const HELD_ITEMS = [
  'none',
  'macho-brace',
  'power-weight',
  'power-bracer',
  'power-belt',
  'power-lens',
  'power-band',
  'power-anklet',
] as const;
export type HeldItem = (typeof HELD_ITEMS)[number];

export const POWER_ITEM_STAT: Partial<Record<HeldItem, Stat>> = {
  'power-weight': 'hp',
  'power-bracer': 'atk',
  'power-belt': 'def',
  'power-lens': 'spa',
  'power-band': 'spd',
  'power-anklet': 'spe',
};

export const HELD_ITEM_LABELS: Record<HeldItem, string> = {
  none: 'No EV item',
  'macho-brace': 'Macho Brace (x2)',
  'power-weight': 'Power Weight (HP)',
  'power-bracer': 'Power Bracer (Atk)',
  'power-belt': 'Power Belt (Def)',
  'power-lens': 'Power Lens (SpA)',
  'power-band': 'Power Band (SpD)',
  'power-anklet': 'Power Anklet (Spe)',
};

/** The modifiers that applied to one party member when a battle was logged. */
export interface MemberSnapshot {
  monId: string;
  heldItem: HeldItem;
  pokerus: boolean;
}

export type ItemEffect =
  | { kind: 'add'; stat: Stat; amount: number }
  | { kind: 'reduce'; stat: Stat; amount: number }
  | { kind: 'reset' };

interface EventBase {
  id: string;
  /** ISO timestamp. */
  at: string;
}

export interface BattleEvent extends EventBase {
  kind: 'battle';
  game: GameId;
  speciesId: string;
  speciesName: string;
  yield: EvSpread;
  count: number;
  members: MemberSnapshot[];
}

export interface ItemEvent extends EventBase {
  kind: 'item';
  game: GameId;
  monId: string;
  itemId: string;
  itemName: string;
  effect: ItemEffect;
  count: number;
}

export interface SetEvent extends EventBase {
  kind: 'set';
  monId: string;
  evs: EvSpread;
}

export type EvEvent = BattleEvent | ItemEvent | SetEvent;

export type RulesById = Record<GameId, GameRules>;

/** Current EVs per tracked Pokémon id. */
export type EvState = Record<string, EvSpread>;
