import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import { useTracker } from '../src/store/tracker';
import { spread } from './helpers';

describe('tracker store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useTracker().resetAll();
  });

  it('logs a battle for the whole party with each member’s modifiers (SV)', () => {
    const t = useTracker();
    const a = t.addMon({ speciesId: 'garchomp' });
    const b = t.addMon({ speciesId: 'gholdengo' });
    t.updateMon(a.id, { heldItem: 'power-anklet' });
    // Lechonk yields 1 HP.
    t.logBattle('lechonk', 3);
    expect(t.evsOf(a.id)).toEqual(spread({ hp: 3, spe: 24 }));
    expect(t.evsOf(b.id)).toEqual(spread({ hp: 3 }));
  });

  it('only the chosen members gain (fainted ones left out)', () => {
    const t = useTracker();
    const a = t.addMon({ speciesId: 'garchomp' });
    const b = t.addMon({ speciesId: 'gholdengo' });
    t.logBattle('lechonk', 1, [a.id]);
    expect(t.evsOf(a.id).hp).toBe(1);
    expect(t.evsOf(b.id).hp).toBe(0);
  });

  it('changing a held item later does not rewrite past battles', () => {
    const t = useTracker();
    const a = t.addMon({ speciesId: 'garchomp' });
    t.updateMon(a.id, { heldItem: 'power-weight' });
    t.logBattle('lechonk', 1);
    t.updateMon(a.id, { heldItem: 'none' });
    t.logBattle('lechonk', 1);
    expect(t.evsOf(a.id).hp).toBe(10);
  });

  it('items, undo and manual set', () => {
    const t = useTracker();
    const a = t.addMon({ speciesId: 'garchomp', startEvs: spread({ atk: 100 }) });
    t.useItem(a.id, 'protein', 3);
    expect(t.evsOf(a.id).atk).toBe(130);
    t.undo();
    expect(t.evsOf(a.id).atk).toBe(100);
    t.setEvs(a.id, spread({ spe: 4 }));
    expect(t.evsOf(a.id)).toEqual(spread({ spe: 4 }));
  });

  it('party holds at most 6; the 7th goes to the box', () => {
    const t = useTracker();
    for (let i = 0; i < 7; i++) t.addMon({ speciesId: 'lechonk' });
    expect(t.party).toHaveLength(6);
    expect(t.boxed).toHaveLength(1);
    expect(t.setInParty(t.boxed[0]!.id, true)).toBe(false);
  });

  it('removing a Pokémon removes it from past events', () => {
    const t = useTracker();
    const a = t.addMon({ speciesId: 'garchomp' });
    const b = t.addMon({ speciesId: 'gholdengo' });
    t.logBattle('lechonk', 1);
    t.removeMon(a.id);
    expect(t.events).toHaveLength(1);
    t.removeMon(b.id);
    expect(t.events).toHaveLength(0);
  });

  it('export then import restores the same state, and persists', async () => {
    const t = useTracker();
    const a = t.addMon({ speciesId: 'garchomp', nickname: 'Chompy' });
    t.logBattle('lechonk', 2);
    const backup = t.exportJson();
    t.resetAll();
    expect(t.mons).toHaveLength(0);
    t.importJson(backup);
    expect(t.getMon(a.id)?.nickname).toBe('Chompy');
    expect(t.evsOf(a.id).hp).toBe(2);
    await nextTick();
    // A fresh store instance reads what the first one saved.
    setActivePinia(createPinia());
    expect(useTracker().evsOf(a.id).hp).toBe(2);
  });

  it('rejects a file that is not a backup', () => {
    expect(() => useTracker().importJson('{"hello":1}')).toThrow(/not an EV Tracker backup/);
  });
});
