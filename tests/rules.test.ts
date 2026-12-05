import { describe, expect, it } from 'vitest';
import { addEvs, subtractEvs } from '../src/rules/caps';
import { koBreakdown, koGain } from '../src/rules/battle';
import { applyItem } from '../src/rules/items';
import { applyEvent, replay } from '../src/rules/engine';
import { overshootAfter, planKos, remaining, statStatus } from '../src/rules/planner';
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

describe('koBreakdown', () => {
  it('shows each step: (3 + 8) x 2 Pokérus = 22 for Nidoqueen with Power Weight in SwSh', () => {
    expect(koBreakdown(spread({ hp: 3 }), { heldItem: 'power-weight', pokerus: true }, SWSH)).toEqual([
      { stat: 'hp', base: 3, power: 8, machoBrace: false, pokerus: true, total: 22 },
    ]);
  });
  it('a Power item on another stat adds its own line', () => {
    expect(koBreakdown(spread({ hp: 3 }), { heldItem: 'power-anklet', pokerus: false }, SV).map((s) => [s.stat, s.total])).toEqual([
      ['hp', 3],
      ['spe', 8],
    ]);
  });
  it('drops Pokérus where the game lacks it', () => {
    expect(koBreakdown(spread({ hp: 3 }), { heldItem: 'none', pokerus: true }, SV)[0]).toMatchObject({ pokerus: false, total: 3 });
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
  it('BDSP berries take 10 even above 100 (the drop-to-100 rule was Gen IV only)', () => {
    expect(applyItem(spread({ hp: 252 }), { kind: 'reduce', stat: 'hp', amount: 10 }, RULES.bdsp)).toEqual(spread({ hp: 242 }));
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

describe('statStatus', () => {
  it.each([
    { cur: 20, tgt: 4, has: true, want: 'over' },
    { cur: 20, tgt: 0, has: true, want: 'over' },
    { cur: 4, tgt: 4, has: true, want: 'done' },
    { cur: 2, tgt: 4, has: true, want: 'short' },
    { cur: 0, tgt: 0, has: true, want: 'none' },
    { cur: 20, tgt: 0, has: false, want: 'none' },
  ])('$cur / $tgt (has target: $has) is $want', ({ cur, tgt, has, want }) => {
    expect(statStatus(cur, tgt, has)).toBe(want);
  });
});

describe('planner', () => {
  it('remaining never negative', () => {
    expect(remaining(spread({ atk: 260 }), spread({ atk: 252, spe: 252 }))).toEqual(spread({ spe: 252 }));
  });
  it('KOs needed; a 252 target never overshoots (the cap absorbs it)', () => {
    const plan = planKos(spread({ spe: 100 }), spread({ spe: 252 }), spread({ spe: 9, hp: 1 }));
    expect(plan.perStat).toEqual([{ stat: 'spe', remaining: 152, perKo: 9, kos: 17, safeKos: 16, leftover: 8, overshootBy: 0 }]);
    expect(plan.overshoot).toEqual(['hp']);
  });

  it('custom target: 128 HP from Nidoqueen (+3 HP) overshoots by 1', () => {
    const plan = planKos(spread({}), spread({ hp: 128 }), spread({ hp: 3 }));
    expect(plan.perStat[0]).toMatchObject({ kos: 43, safeKos: 42, leftover: 2, overshootBy: 1 });
  });

  it('next KO overshoots when the remaining EVs are smaller than the yield', () => {
    const plan = planKos(spread({ hp: 126 }), spread({ hp: 128 }), spread({ hp: 3 }));
    expect(plan.perStat[0]).toMatchObject({ remaining: 2, kos: 1, safeKos: 0, leftover: 2, overshootBy: 1 });
  });

  it('exact fit has no overshoot', () => {
    expect(planKos(spread({}), spread({ hp: 126 }), spread({ hp: 3 })).perStat[0]).toMatchObject({ kos: 42, overshootBy: 0, leftover: 0 });
  });

  it('a stat already at the cap is not reported as wasted', () => {
    expect(planKos(spread({ hp: 252 }), spread({ hp: 252, spe: 100 }), spread({ hp: 1, spe: 1 })).overshoot).toEqual([]);
  });

  it('overshootAfter reports EVs past target, ignoring cap-absorbed gains and untargeted members', () => {
    const target = spread({ hp: 128, spe: 252 });
    expect(overshootAfter(spread({ hp: 126, spe: 250 }), spread({ hp: 129, spe: 252 }), target)).toEqual([{ stat: 'hp', by: 1 }]);
    expect(overshootAfter(spread({}), spread({ atk: 3 }), target)).toEqual([{ stat: 'atk', by: 3 }]);
    expect(overshootAfter(spread({}), spread({ atk: 3 }), spread({}))).toEqual([]);
  });
});
