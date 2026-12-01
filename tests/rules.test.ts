import { describe, expect, it } from 'vitest';
import { addEvs, subtractEvs } from '../src/rules/caps';
import { koGain } from '../src/rules/battle';
import { applyItem } from '../src/rules/items';
import { applyEvent, replay } from '../src/rules/engine';
import { planKos, remaining } from '../src/rules/planner';
import type { BattleEvent, EvEvent, HeldItem, ItemEvent } from '../src/rules/types';
import { RULES, SV, SWSH, spread } from './helpers';

describe('caps', () => {
  it.each([
    { name: 'plain add', cur: { spe: 0 }, gain: { spe: 9 }, want: { spe: 9 } },
    { name: 'stops at 252 per stat', cur: { spe: 250 }, gain: { spe: 9 }, want: { spe: 252 } },
    { name: 'already at 252', cur: { spe: 252 }, gain: { spe: 9 }, want: { spe: 252 } },
    { name: 'stops at 510 total', cur: { atk: 252, spe: 252, hp: 4 }, gain: { def: 9 }, want: { atk: 252, spe: 252, hp: 4, def: 2 } },
    { name: 'total cap fills in stat order', cur: { atk: 252, spe: 252 }, gain: { hp: 5, def: 5 }, want: { atk: 252, spe: 252, hp: 5, def: 1 } },
    { name: 'full 510 gains nothing', cur: { atk: 252, spe: 252, hp: 6 }, gain: { hp: 3 }, want: { atk: 252, spe: 252, hp: 6 } },
  ])('$name', ({ cur, gain, want }) => {
    expect(addEvs(spread(cur), spread(gain), SV)).toEqual(spread(want));
  });

  it('subtract never goes below 0', () => {
    expect(subtractEvs(spread({ spe: 4 }), spread({ spe: 10 }))).toEqual(spread({}));
  });
});

describe('koGain', () => {
  const caterpie = spread({ hp: 1 });
  const cases: { name: string; game: typeof SV; item: HeldItem; pokerus: boolean; want: Partial<Record<string, number>> }[] = [
    { name: 'plain KO', game: SV, item: 'none', pokerus: false, want: { hp: 1 } },
    { name: 'Power Weight 1 + 8', game: SV, item: 'power-weight', pokerus: false, want: { hp: 9 } },
    { name: 'Power item on another stat', game: SV, item: 'power-anklet', pokerus: false, want: { hp: 1, spe: 8 } },
    { name: 'Pokérus (1 + 8) x 2 in SwSh', game: SWSH, item: 'power-weight', pokerus: true, want: { hp: 18 } },
    { name: 'Macho Brace + Pokérus 1 x 2 x 2 in SwSh', game: SWSH, item: 'macho-brace', pokerus: true, want: { hp: 4 } },
    { name: 'Pokérus ignored in SV', game: SV, item: 'power-weight', pokerus: true, want: { hp: 9 } },
    { name: 'Macho Brace ignored in SV', game: SV, item: 'macho-brace', pokerus: false, want: { hp: 1 } },
  ];
  it.each(cases)('$name', ({ game, item, pokerus, want }) => {
    expect(koGain(caterpie, { heldItem: item, pokerus }, game)).toEqual(spread(want));
  });
});

describe('items', () => {
  it('vitamin adds 10', () => {
    expect(applyItem(spread({}), { kind: 'add', stat: 'atk', amount: 10 }, SV)).toEqual(spread({ atk: 10 }));
  });
  it('vitamin past 100 works in Gen 8+ and stops at 252', () => {
    expect(applyItem(spread({ atk: 150 }), { kind: 'add', stat: 'atk', amount: 10 }, SV)).toEqual(spread({ atk: 160 }));
    expect(applyItem(spread({ atk: 250 }), { kind: 'add', stat: 'atk', amount: 10 }, SV)).toEqual(spread({ atk: 252 }));
  });
  it('vitamin respects the 510 total', () => {
    expect(applyItem(spread({ atk: 252, spe: 252 }), { kind: 'add', stat: 'hp', amount: 10 }, SV)).toEqual(
      spread({ atk: 252, spe: 252, hp: 6 }),
    );
  });
  it('berry takes 10, floor 0', () => {
    expect(applyItem(spread({ def: 14 }), { kind: 'reduce', stat: 'def', amount: 10 }, SV)).toEqual(spread({ def: 4 }));
    expect(applyItem(spread({ def: 4 }), { kind: 'reduce', stat: 'def', amount: 10 }, SV)).toEqual(spread({}));
  });
  it('Fresh-Start Mochi resets everything', () => {
    expect(applyItem(spread({ atk: 252, spe: 100 }), { kind: 'reset' }, SV)).toEqual(spread({}));
  });
});

let n = 0;
function battle(partial: Partial<BattleEvent>): BattleEvent {
  return {
    id: `b${n++}`,
    at: '2026-12-01T00:00:00Z',
    kind: 'battle',
    game: 'sv',
    speciesId: 'caterpie',
    speciesName: 'Caterpie',
    yield: spread({ hp: 1 }),
    count: 1,
    members: [{ monId: 'a', heldItem: 'none', pokerus: false }],
    ...partial,
  };
}
function item(partial: Partial<ItemEvent>): ItemEvent {
  return {
    id: `i${n++}`,
    at: '2026-12-01T00:00:00Z',
    kind: 'item',
    game: 'sv',
    monId: 'a',
    itemId: 'hp-up',
    itemName: 'HP Up',
    effect: { kind: 'add', stat: 'hp', amount: 10 },
    count: 1,
    ...partial,
  };
}

describe('engine', () => {
  it('3 KOs of a 1-Speed species with Power Anklet give 27 Speed', () => {
    const e = battle({ yield: spread({ spe: 1 }), count: 3, members: [{ monId: 'a', heldItem: 'power-anklet', pokerus: false }] });
    expect(replay([e], RULES).a).toEqual(spread({ spe: 27 }));
  });

  it('every party member gains, each with its own modifiers', () => {
    const e = battle({
      game: 'swsh',
      members: [
        { monId: 'lead', heldItem: 'none', pokerus: false },
        { monId: 'bench1', heldItem: 'power-weight', pokerus: true },
        { monId: 'bench2', heldItem: 'macho-brace', pokerus: false },
      ],
    });
    const state = replay([e], RULES);
    expect(state.lead).toEqual(spread({ hp: 1 }));
    expect(state.bench1).toEqual(spread({ hp: 18 }));
    expect(state.bench2).toEqual(spread({ hp: 2 }));
  });

  it('applies KOs one by one so the cap holds', () => {
    const e = battle({ count: 40, members: [{ monId: 'a', heldItem: 'power-weight', pokerus: false }] });
    expect(replay([e], RULES).a).toEqual(spread({ hp: 252 }));
  });

  it('set event overrides, later events build on it', () => {
    const events: EvEvent[] = [
      { id: 's', at: '2026-12-01T00:00:00Z', kind: 'set', monId: 'a', evs: spread({ hp: 100 }) },
      item({ count: 2 }),
    ];
    expect(replay(events, RULES).a).toEqual(spread({ hp: 120 }));
  });

  it('undo = replay without the last event', () => {
    const events: EvEvent[] = [battle({ count: 5 }), item({ count: 3 })];
    const before = replay(events.slice(0, 1), RULES);
    const after = replay(events, RULES);
    expect(after.a).toEqual(spread({ hp: 35 }));
    expect(replay(events.slice(0, -1), RULES)).toEqual(before);
  });

  it('applyEvent does not mutate the previous state', () => {
    const s0 = replay([battle({})], RULES);
    const copy = structuredClone(s0);
    applyEvent(s0, battle({}), RULES);
    expect(s0).toEqual(copy);
  });
});

describe('planner', () => {
  it('remaining never negative', () => {
    expect(remaining(spread({ atk: 260 }), spread({ atk: 252, spe: 252 }))).toEqual(spread({ spe: 252 }));
  });
  it('KOs needed and overshoot', () => {
    const plan = planKos(spread({ spe: 100 }), spread({ spe: 252 }), spread({ spe: 9, hp: 1 }));
    expect(plan.perStat).toEqual([{ stat: 'spe', remaining: 152, kos: 17 }]);
    expect(plan.overshoot).toEqual(['hp']);
  });
});
