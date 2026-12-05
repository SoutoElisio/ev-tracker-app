import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { games, gamesData, items, rulesById, species, speciesById, speciesLabel, unverifiedRules } from '../src/data';
import { GAME_IDS, STATS, spreadTotal } from '../src/rules/types';

function loadBulbapedia() {
  const text = readFileSync(resolve(import.meta.dirname, 'fixtures/bulbapedia-yields.txt'), 'utf8');
  const section = (name: string) => {
    const lines = text.split('\n');
    const start = lines.indexOf(`#${name}`);
    return lines[start + 1]!.split(',').map((pair) => {
      const i = pair.lastIndexOf(':');
      return [pair.slice(0, i), pair.slice(i + 1)] as const;
    });
  };
  const base = new Map(section('BASE'));
  const forms = new Map<string, string[]>();
  for (const [key, y] of section('FORMS')) {
    const dex = key.split('/')[0]!;
    forms.set(dex, [...(forms.get(dex) ?? []), y]);
  }
  return { base, forms };
}

const yieldKey = (y: Record<string, number>) => STATS.map((s) => y[s]).join('');

describe('games.json', () => {
  it('has every game the app supports', () => {
    expect(games.map((g) => g.id).sort()).toEqual([...GAME_IDS].sort());
  });
  it('Pokérus and Macho Brace are absent in Scarlet/Violet', () => {
    expect(rulesById.sv.pokerus).toBe(false);
    expect(rulesById.sv.machoBrace).toBe(false);
  });
  it('rule sources are all listed', () => {
    for (const g of games) for (const r of Object.values(g.rules)) expect(gamesData.sources[r.source]).toBeDefined();
  });
  it('every rule cites a known source', () => {
    for (const g of games) for (const r of Object.values(g.rules)) expect(r.source).toMatch(/^(ev|expShare|machoBrace|mochi|pokerus)$/);
  });
});

describe('unverifiedRules', () => {
  it('gives bare "Game: Rule" lines', () => {
    for (const line of unverifiedRules()) expect(line).toMatch(/^[^:]+: [^—]+$/);
  });
  it('is empty: Pokérus in SwSh and BDSP and the BDSP vitamin cap are confirmed', () => {
    expect(rulesById.swsh.pokerus).toBe(true);
    expect(rulesById.bdsp.pokerus).toBe(true);
    expect(rulesById.bdsp.addItemCap).toBe(252);
    expect(unverifiedRules()).toEqual([]);
  });
});

describe('items.json', () => {
  it('has no feathers in BDSP, and EV berries in all three games', () => {
    const inGame = (g: string, re: RegExp) => items.filter((i) => i.games.includes(g as never) && re.test(i.id));
    expect(inGame('bdsp', /-feather$/)).toEqual([]);
    for (const g of ['swsh', 'bdsp', 'sv']) expect(inGame(g, /-berry$/)).toHaveLength(6);
  });
  it('has the six vitamins, berries and the reset mochi', () => {
    expect(items.filter((i) => i.group === 'vitamin')).toHaveLength(6);
    expect(items.filter((i) => i.group === 'berry')).toHaveLength(6);
    expect(items.find((i) => i.id === 'fresh-start-mochi')?.effect.kind).toBe('reset');
  });
});

describe('species.json', () => {
  it('ids are unique and every species yields 1 to 3 EVs', () => {
    expect(speciesById.size).toBe(species.length);
    for (const s of species) {
      const total = spreadTotal(s.yield);
      expect(total, s.id).toBeGreaterThanOrEqual(1);
      expect(total, s.id).toBeLessThanOrEqual(3);
    }
  });

  it('covers each game with a plausible number of species', () => {
    const count = (g: string) => species.filter((s) => s.games.includes(g as never)).length;
    expect(count('swsh')).toBeGreaterThan(500);
    expect(count('bdsp')).toBe(493);
    expect(count('sv')).toBeGreaterThan(600);
  });

  it('matches Bulbapedia (second source) for every species', () => {
    const { base, forms } = loadBulbapedia();
    const mismatches: string[] = [];
    for (const s of species) {
      const ours = yieldKey(s.yield);
      const dex = String(s.dex);
      const candidates = s.form ? [...(forms.get(dex) ?? []), base.get(dex)] : [base.get(dex), ...(forms.get(dex) ?? [])];
      if (!candidates.includes(ours)) mismatches.push(`${s.id} (#${dex}) ours=${ours} bulbapedia=${candidates.join('|')}`);
    }
    expect(mismatches).toEqual([]);
  });
});

describe('regional variants', () => {
  it('names a same-yield regional form alongside the species, only in games that have it', () => {
    const wooper = speciesById.get('wooper')!;
    expect(speciesLabel(wooper, 'sv')).toBe('Wooper / Paldean Wooper');
    expect(speciesLabel(wooper, 'bdsp')).toBe('Wooper');
    expect(speciesLabel(speciesById.get('zigzagoon')!, 'swsh')).toBe('Zigzagoon / Galarian Zigzagoon');
  });
  it('keeps a regional form with a different yield as its own entry', () => {
    expect(speciesById.get('meowth-galar')?.name).toBe('Galarian Meowth');
    expect(speciesById.get('meowth-galar')?.yield).not.toEqual(speciesById.get('meowth')?.yield);
  });
});
