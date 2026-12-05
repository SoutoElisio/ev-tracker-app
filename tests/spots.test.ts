import { describe, expect, it } from 'vitest';
import { speciesById, spotsData, trainingPicks, trainingSpecies } from '../src/data';
import { GAME_IDS, STATS } from '../src/rules/types';

describe('training-spots.json', () => {
  it('every pick gives the stat it is listed for, per the species yield data', () => {
    for (const s of spotsData.spots) {
      const sp = speciesById.get(s.speciesId);
      expect(sp, s.speciesId).toBeDefined();
      expect(sp!.yield[s.stat], `${s.speciesId} for ${s.stat} in ${s.game}`).toBeGreaterThan(0);
    }
  });

  it('every pick is a species of that game', () => {
    for (const s of spotsData.spots) expect(speciesById.get(s.speciesId)!.games, `${s.speciesId} in ${s.game}`).toContain(s.game);
  });

  it('every pick cites at least one known guide, and every guide is for that game', () => {
    for (const s of spotsData.spots) {
      expect(s.sources.length).toBeGreaterThan(0);
      for (const key of s.sources) {
        expect(spotsData.sources[key], key).toBeDefined();
        expect(spotsData.sources[key]!.game).toBe(s.game);
      }
    }
  });

  it('has at least one pick for every stat in every game, and two guides per game', () => {
    for (const g of GAME_IDS) {
      for (const st of STATS) expect(trainingPicks(g, st).length, `${g} ${st}`).toBeGreaterThan(0);
      expect(Object.values(spotsData.sources).filter((s) => s.game === g).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('trainingPicks', () => {
  it('ranks picks that more guides agree on first', () => {
    const picks = trainingPicks('swsh', 'hp');
    expect(picks[0]!.speciesId).toBe('skwovet');
    expect(picks[0]!.agreeing).toBe(3);
  });

  it('counts agreement per species, even where guides name different spots', () => {
    const rolycoly = trainingPicks('swsh', 'def').filter((p) => p.speciesId === 'rolycoly');
    expect(rolycoly.length).toBeGreaterThan(1);
    for (const p of rolycoly) expect(p.agreeing).toBe(3);
  });

  it('carries the yield from the species data', () => {
    const p = trainingPicks('bdsp', 'spe').find((x) => x.speciesId === 'floatzel');
    expect(p?.yield).toBe(2);
  });
});

describe('trainingSpecies', () => {
  it('lists each species once, with all its spots', () => {
    const groups = trainingSpecies('sv', 'spa');
    const psyduck = groups.filter((g) => g.speciesId === 'psyduck');
    expect(psyduck).toHaveLength(1);
    expect(psyduck[0]!.spots.map((s) => s.location)).toHaveLength(2);
    expect(new Set(groups.map((g) => g.speciesId)).size).toBe(groups.length);
  });

  it('keeps the ranking: Skwovet first for HP in Sword/Shield', () => {
    expect(trainingSpecies('swsh', 'hp')[0]).toMatchObject({ speciesId: 'skwovet', yield: 1 });
  });
});
