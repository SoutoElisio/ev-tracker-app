import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { items, rulesById, speciesById, speciesLabel } from '../data';
import { replay } from '../rules/engine';
import { emptySpread, type EvEvent, type EvSpread, type GameId, type HeldItem } from '../rules/types';
import { emptySave, parseSave, type Mon, type SaveFile } from './schema';

export const STORAGE_KEY = 'ev-tracker:save';
export const PARTY_SIZE = 6;

/** localStorage when available (browser, Capacitor); in-memory otherwise (tests). */
const memory = new Map<string, string>();
const storage = {
  get: (k: string) => (typeof localStorage !== 'undefined' ? localStorage.getItem(k) : (memory.get(k) ?? null)),
  set: (k: string, v: string) => (typeof localStorage !== 'undefined' ? localStorage.setItem(k, v) : memory.set(k, v)),
};

function newId(): string {
  // randomUUID needs a secure context; fall back for plain-http LAN testing.
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function load(): SaveFile {
  const text = storage.get(STORAGE_KEY);
  if (!text) return emptySave();
  try {
    return parseSave(text);
  } catch (e) {
    console.error('Saved data could not be read; starting fresh.', e);
    return emptySave();
  }
}

export const useTracker = defineStore('tracker', () => {
  const initial = load();
  const game = ref<GameId>(initial.game);
  const mons = ref<Mon[]>(initial.mons);
  const events = ref<EvEvent[]>(initial.events);
  const lastBattle = ref<SaveFile['lastBattle']>(initial.lastBattle);

  const snapshot = (): SaveFile => ({
    version: 1,
    game: game.value,
    mons: mons.value,
    events: events.value,
    lastBattle: lastBattle.value,
  });
  watch([game, mons, events, lastBattle], () => storage.set(STORAGE_KEY, JSON.stringify(snapshot())), { deep: true });

  // ---- derived state ----
  const evState = computed(() => replay(events.value, rulesById));
  const evsOf = (monId: string): EvSpread => evState.value[monId] ?? emptySpread();
  const monsInGame = computed(() => mons.value.filter((m) => m.game === game.value));
  const party = computed(() => monsInGame.value.filter((m) => m.inParty));
  const boxed = computed(() => monsInGame.value.filter((m) => !m.inParty));
  /** Party members that gain EVs from a battle: everyone not marked fainted. */
  const gainers = computed(() => party.value.filter((m) => !m.fainted));
  const rules = computed(() => rulesById[game.value]);
  const getMon = (id: string) => mons.value.find((m) => m.id === id);

  const push = (e: EvEvent) => {
    events.value = [...events.value, e];
  };
  const now = () => new Date().toISOString();

  // ---- Pokémon ----
  function addMon(input: { speciesId: string; nickname?: string; target?: EvSpread; startEvs?: EvSpread }): Mon {
    const sp = speciesById.get(input.speciesId);
    if (!sp) throw new Error(`Unknown species ${input.speciesId}`);
    const mon: Mon = {
      id: newId(),
      speciesId: sp.id,
      nickname: input.nickname?.trim() || sp.name,
      game: game.value,
      target: input.target ?? emptySpread(),
      heldItem: 'none',
      pokerus: false,
      inParty: party.value.length < PARTY_SIZE,
      fainted: false,
      createdAt: now(),
    };
    mons.value = [...mons.value, mon];
    if (input.startEvs && Object.values(input.startEvs).some((v) => v > 0)) {
      push({ id: newId(), at: now(), kind: 'set', monId: mon.id, evs: { ...input.startEvs } });
    }
    return mon;
  }

  function updateMon(id: string, patch: Partial<Pick<Mon, 'nickname' | 'target' | 'heldItem' | 'pokerus'>>) {
    mons.value = mons.value.map((m) => (m.id === id ? { ...m, ...patch } : m));
  }

  /** Marks a Pokémon fainted (gains no EVs) or not. Nothing clears it but the player. */
  function setFainted(id: string, fainted: boolean) {
    mons.value = mons.value.map((m) => (m.id === id ? { ...m, fainted } : m));
  }

  /** Moves a Pokémon between party and box. Returns false if the party is full. */
  function setInParty(id: string, inParty: boolean): boolean {
    if (inParty && party.value.length >= PARTY_SIZE) return false;
    mons.value = mons.value.map((m) => (m.id === id ? { ...m, inParty } : m));
    return true;
  }

  /**
   * Moves a Pokémon to another game, like a Pokémon HOME transfer. Past battles keep
   * their own game's rules. Pokérus stays recorded (dormant where the game lacks it);
   * a Macho Brace is unequipped where it doesn't exist. The selector follows the Pokémon.
   * Returns false if the Pokémon doesn't exist or is already in that game.
   */
  function moveToGame(id: string, target: GameId): boolean {
    const mon = getMon(id);
    if (!mon || mon.game === target) return false;
    const roomInParty = mons.value.filter((m) => m.game === target && m.inParty).length < PARTY_SIZE;
    const heldItem = mon.heldItem === 'macho-brace' && !rulesById[target].machoBrace ? 'none' : mon.heldItem;
    mons.value = mons.value.map((m) => (m.id === id ? { ...m, game: target, inParty: roomInParty, heldItem } : m));
    game.value = target;
    return true;
  }

  function removeMon(id: string) {
    mons.value = mons.value.filter((m) => m.id !== id);
    events.value = events.value.flatMap((e): EvEvent[] => {
      if (e.kind === 'battle') {
        const members = e.members.filter((m) => m.monId !== id);
        return members.length ? [{ ...e, members }] : [];
      }
      return e.monId === id ? [] : [e];
    });
  }

  // ---- events ----
  /** Logs `count` KOs of a species for the given party members (default: all that haven't fainted). Fainted ones never gain. */
  function logBattle(speciesId: string, count: number, memberIds?: string[]) {
    const sp = speciesById.get(speciesId);
    if (!sp) throw new Error(`Unknown species ${speciesId}`);
    const ids = memberIds ?? gainers.value.map((m) => m.id);
    const members = gainers.value
      .filter((m) => ids.includes(m.id))
      .map((m) => ({ monId: m.id, heldItem: m.heldItem as HeldItem, pokerus: m.pokerus }));
    if (!members.length || count < 1) return;
    push({
      id: newId(),
      at: now(),
      kind: 'battle',
      game: game.value,
      speciesId: sp.id,
      speciesName: speciesLabel(sp, game.value),
      yield: { ...sp.yield },
      count,
      members,
    });
    lastBattle.value = { speciesId: sp.id, count };
  }

  function useItem(monId: string, itemId: string, count = 1) {
    const item = items.find((i) => i.id === itemId);
    const mon = getMon(monId);
    if (!item || !mon || count < 1) return;
    push({ id: newId(), at: now(), kind: 'item', game: mon.game, monId, itemId, itemName: item.name, effect: item.effect, count });
  }

  /** Manual correction: sets EVs to exactly these values. */
  function setEvs(monId: string, evs: EvSpread) {
    push({ id: newId(), at: now(), kind: 'set', monId, evs: { ...evs } });
  }

  function undo() {
    events.value = events.value.slice(0, -1);
  }

  function deleteEvent(id: string) {
    events.value = events.value.filter((e) => e.id !== id);
  }

  // ---- backup ----
  const exportJson = () => JSON.stringify(snapshot(), null, 2);
  function importJson(text: string) {
    const save = parseSave(text);
    game.value = save.game;
    mons.value = save.mons;
    events.value = save.events;
    lastBattle.value = save.lastBattle;
  }
  function resetAll() {
    importJson(JSON.stringify(emptySave()));
  }

  return {
    game, mons, events, lastBattle,
    evState, evsOf, monsInGame, party, boxed, gainers, rules, getMon,
    addMon, updateMon, setFainted, setInParty, moveToGame, removeMon,
    logBattle, useItem, setEvs, undo, deleteEvent,
    exportJson, importJson, resetAll,
  };
});
