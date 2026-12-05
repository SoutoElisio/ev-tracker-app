import { z } from 'zod';
import gamesJson from '../../data/games.json';
import itemsJson from '../../data/items.json';
import speciesJson from '../../data/species.json';
import spotsJson from '../../data/training-spots.json';
import { GAME_IDS, STATS, type GameId, type GameRules, type ItemEffect, type RulesById } from '../rules/types';

const statSchema = z.enum(STATS);
const gameIdSchema = z.enum(GAME_IDS);
const spreadSchema = z.object({
  hp: z.number().int(),
  atk: z.number().int(),
  def: z.number().int(),
  spa: z.number().int(),
  spd: z.number().int(),
  spe: z.number().int(),
});

const rule = <T extends z.ZodType>(value: T) =>
  z.object({ value, verified: z.boolean(), source: z.string(), note: z.string().optional() });

const gamesSchema = z.object({
  sources: z.record(z.string(), z.url()),
  games: z.array(
    z.object({
      id: gameIdSchema,
      name: z.string(),
      gen: z.union([z.literal(8), z.literal(9)]),
      rules: z.object({
        perStatCap: rule(z.number().int().positive()),
        totalCap: rule(z.number().int().positive()),
        powerItemBonus: rule(z.number().int().nonnegative()),
        addItemCap: rule(z.number().int().positive()),
        pokerus: rule(z.boolean()),
        machoBrace: rule(z.boolean()),
        benchedGainFull: rule(z.boolean()),
      }),
    }),
  ),
  assumptions: z.array(z.string()),
});

const effectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('add'), stat: statSchema, amount: z.number().int().positive() }),
  z.object({ kind: z.literal('reduce'), stat: statSchema, amount: z.number().int().positive() }),
  z.object({ kind: z.literal('reset') }),
]);

const itemsSchema = z.object({
  sources: z.record(z.string(), z.url()),
  note: z.string(),
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      group: z.enum(['vitamin', 'feather', 'mochi', 'berry']),
      effect: effectSchema,
      games: z.array(gameIdSchema),
      source: z.string(),
    }),
  ),
});

const speciesSchema = z.object({
  source: z.url(),
  generatedAt: z.string(),
  note: z.string(),
  species: z.array(
    z.object({
      id: z.string(),
      dex: z.number().int().positive(),
      name: z.string(),
      form: z.string().optional(),
      yield: spreadSchema,
      games: z.array(gameIdSchema).min(1),
      /** Regional forms with the same yield, folded into this entry. */
      variants: z.array(z.object({ name: z.string(), games: z.array(gameIdSchema).min(1) })).optional(),
    }),
  ),
});

export const gamesData = gamesSchema.parse(gamesJson);
export const itemsData = itemsSchema.parse(itemsJson);
export const speciesData = speciesSchema.parse(speciesJson);

export type GameInfo = (typeof gamesData.games)[number];
export type ItemInfo = (typeof itemsData.items)[number] & { effect: ItemEffect };
export type Species = (typeof speciesData.species)[number];

export const games: GameInfo[] = gamesData.games;
export const items: ItemInfo[] = itemsData.items;
export const species: Species[] = speciesData.species;
export const speciesById = new Map(species.map((s) => [s.id, s]));

/**
 * A species' name plus any regional forms that yield the same EVs, e.g. "Wooper / Paldean Wooper".
 * With a game, only forms found in that game; without one, all of them.
 */
export function speciesLabel(sp: Species, game?: GameId): string {
  const variants = (sp.variants ?? []).filter((v) => !game || v.games.includes(game)).map((v) => v.name);
  return [sp.name, ...variants].join(' / ');
}

function flatten(g: GameInfo): GameRules {
  const r = g.rules;
  return {
    id: g.id,
    name: g.name,
    gen: g.gen,
    perStatCap: r.perStatCap.value,
    totalCap: r.totalCap.value,
    powerItemBonus: r.powerItemBonus.value,
    addItemCap: r.addItemCap.value,
    pokerus: r.pokerus.value,
    machoBrace: r.machoBrace.value,
    benchedGainFull: r.benchedGainFull.value,
  };
}

export const rulesById = Object.fromEntries(games.map((g) => [g.id, flatten(g)])) as RulesById;

export function gameName(id: GameId): string {
  return rulesById[id].name;
}

const RULE_LABELS: Record<keyof GameInfo['rules'], string> = {
  perStatCap: 'Per-stat cap',
  totalCap: 'Total cap',
  powerItemBonus: 'Power item bonus',
  addItemCap: 'Vitamin cap',
  pokerus: 'Pokérus',
  machoBrace: 'Macho Brace',
  benchedGainFull: 'EVs for benched Pokémon',
};

export const SOURCE_LABELS: Record<string, string> = {
  ev: 'Effort values',
  expShare: 'Exp. Share',
  machoBrace: 'Macho Brace',
  mochi: 'Mochi',
  pokerus: 'Pokérus',
};

/** Rules still awaiting cross-reference, as "Game: Rule" lines for Settings. */
export function unverifiedRules(): string[] {
  return games.flatMap((g) =>
    (Object.keys(g.rules) as (keyof GameInfo['rules'])[])
      .filter((k) => !g.rules[k].verified)
      .map((k) => `${g.name}: ${RULE_LABELS[k]}`),
  );
}

// ---- training picks ----

const STAGES = ['early', 'mid', 'late', 'postgame'] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABELS: Record<Stage, string> = { early: 'Early game', mid: 'Mid game', late: 'Late game', postgame: 'Post-game' };

const spotsSchema = z.object({
  note: z.string(),
  sources: z.record(z.string(), z.object({ game: gameIdSchema, name: z.string(), url: z.url() })),
  spots: z.array(
    z.object({
      game: gameIdSchema,
      stat: statSchema,
      speciesId: z.string(),
      location: z.string(),
      sources: z.array(z.string()).min(1),
      stage: z.enum(STAGES).optional(),
      levels: z.string().optional(),
    }),
  ),
});

export const spotsData = spotsSchema.parse(spotsJson);
export type Spot = (typeof spotsData.spots)[number];
export type TrainingPick = Spot & {
  name: string;
  /** EVs of this stat per KO, from species.json. */
  yield: number;
  /** How many guides name this species for this stat in this game (any location). */
  agreeing: number;
  links: { name: string; url: string }[];
};

/**
 * Where to train a stat in a game, from the guides in training-spots.json.
 * Species more guides agree on come first, then earlier spots, then higher yields.
 */
export function trainingPicks(game: GameId, stat: (typeof STATS)[number]): TrainingPick[] {
  const spots = spotsData.spots.filter((s) => s.game === game && s.stat === stat);
  const guidesFor = (id: string) => new Set(spots.filter((s) => s.speciesId === id).flatMap((s) => s.sources)).size;
  const stageRank = (s?: Stage) => (s ? STAGES.indexOf(s) : 1.5);
  return spots
    .map((s) => {
      const sp = speciesById.get(s.speciesId)!;
      return {
        ...s,
        name: speciesLabel(sp, game),
        yield: sp.yield[stat],
        agreeing: guidesFor(s.speciesId),
        links: s.sources.map((k) => ({ name: spotsData.sources[k]!.name, url: spotsData.sources[k]!.url })),
      };
    })
    .sort((a, b) => b.agreeing - a.agreeing || stageRank(a.stage) - stageRank(b.stage) || b.yield - a.yield);
}

export type TrainingSpecies = {
  speciesId: string;
  name: string;
  yield: number;
  /** Shared stage when every spot has the same one. */
  stage?: Stage;
  spots: Pick<Spot, 'location' | 'stage' | 'levels'>[];
};

/** trainingPicks() grouped so each species appears once, in the same order, with all its spots. */
export function trainingSpecies(game: GameId, stat: (typeof STATS)[number]): TrainingSpecies[] {
  const groups = new Map<string, TrainingSpecies>();
  for (const p of trainingPicks(game, stat)) {
    const g = groups.get(p.speciesId) ?? { speciesId: p.speciesId, name: p.name, yield: p.yield, spots: [] };
    g.spots.push({ location: p.location, stage: p.stage, levels: p.levels });
    groups.set(p.speciesId, g);
  }
  for (const g of groups.values()) {
    const stages = new Set(g.spots.map((s) => s.stage));
    if (stages.size === 1) g.stage = g.spots[0]!.stage;
  }
  return [...groups.values()];
}
