import { z } from 'zod';
import { APP_NAME } from '../appInfo';
import { GAME_IDS, HELD_ITEMS, STATS } from '../rules/types';

const stat = z.enum(STATS);
const gameId = z.enum(GAME_IDS);
const spread = z.object({
  hp: z.number().int().min(0),
  atk: z.number().int().min(0),
  def: z.number().int().min(0),
  spa: z.number().int().min(0),
  spd: z.number().int().min(0),
  spe: z.number().int().min(0),
});

export const monSchema = z.object({
  id: z.string(),
  speciesId: z.string(),
  nickname: z.string(),
  game: gameId,
  target: spread,
  heldItem: z.enum(HELD_ITEMS),
  pokerus: z.boolean(),
  inParty: z.boolean(),
  /** Fainted Pokémon gain no EVs. Stays set until the player unmarks it. Older saves lack it. */
  fainted: z.boolean().default(false),
  createdAt: z.string(),
});

const memberSchema = z.object({ monId: z.string(), heldItem: z.enum(HELD_ITEMS), pokerus: z.boolean() });

const effectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('add'), stat, amount: z.number().int() }),
  z.object({ kind: z.literal('reduce'), stat, amount: z.number().int() }),
  z.object({ kind: z.literal('reset') }),
]);

export const eventSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string(),
    at: z.string(),
    kind: z.literal('battle'),
    game: gameId,
    speciesId: z.string(),
    speciesName: z.string(),
    yield: spread,
    count: z.number().int().positive(),
    members: z.array(memberSchema),
  }),
  z.object({
    id: z.string(),
    at: z.string(),
    kind: z.literal('item'),
    game: gameId,
    monId: z.string(),
    itemId: z.string(),
    itemName: z.string(),
    effect: effectSchema,
    count: z.number().int().positive(),
  }),
  z.object({ id: z.string(), at: z.string(), kind: z.literal('set'), monId: z.string(), evs: spread }),
]);

export const SAVE_VERSION = 1;

export const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  game: gameId,
  mons: z.array(monSchema),
  events: z.array(eventSchema),
  lastBattle: z.object({ speciesId: z.string(), count: z.number().int().positive() }).nullable(),
});

export type Mon = z.infer<typeof monSchema>;
export type SaveFile = z.infer<typeof saveSchema>;

export function emptySave(): SaveFile {
  return { version: SAVE_VERSION, game: 'sv', mons: [], events: [], lastBattle: null };
}

/** Parses saved or imported JSON. Throws a readable error when the file is not a valid save. */
export function parseSave(text: string): SaveFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const result = saveSchema.safeParse(raw);
  if (!result.success) throw new Error(`That file is not an ${APP_NAME} backup (${result.error.issues[0]?.message}).`);
  return result.data;
}
