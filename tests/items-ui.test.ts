import { describe, expect, it } from 'vitest';
import { applyItemTimes } from '../src/rules/items';
import { itemResultText } from '../src/ui/format';
import type { ItemEffect } from '../src/rules/types';
import { SV, spread } from './helpers';

const calcium: ItemEffect = { kind: 'add', stat: 'spa', amount: 10 };
const hondew: ItemEffect = { kind: 'reduce', stat: 'spa', amount: 10 };
const caps = { perStat: 252, total: 510 };

function run(name: string, effect: ItemEffect, start: Partial<Record<string, number>>, count: number) {
  const before = spread(start);
  const { after, used } = applyItemTimes(before, effect, SV, count);
  return { used, text: itemResultText(name, effect, count, used, before, after, caps) };
}

describe('applyItemTimes + itemResultText', () => {
  it('names the stat', () => {
    expect(run('Calcium', calcium, {}, 1)).toEqual({ used: 1, text: 'Calcium ×1: +10 SpA' });
  });
  it('caps at 252 and reports unused items', () => {
    expect(run('Calcium', calcium, { spa: 230 }, 4)).toEqual({
      used: 3,
      text: 'Calcium ×3: +22 SpA (capped at 252). Only 3 of 4 could be used.',
    });
  });
  it('no effect at the cap: nothing used', () => {
    expect(run('Calcium', calcium, { spa: 252 }, 1)).toEqual({ used: 0, text: 'Calcium: no effect (SpA already at 252). Nothing logged.' });
  });
  it('no effect at the 510 total', () => {
    expect(run('Calcium', calcium, { atk: 252, spe: 252, hp: 6 }, 1).text).toMatch(/total already at 510/);
  });
  it('berries name the stat and stop at 0', () => {
    expect(run('Hondew Berry', hondew, { spa: 14 }, 2)).toEqual({ used: 2, text: 'Hondew Berry ×2: −14 SpA (stopped at 0)' });
  });
  it('reset reports what was lost', () => {
    expect(run('Fresh-Start Mochi', { kind: 'reset' }, { spa: 70, hp: 20 }, 1).text).toBe('Fresh-Start Mochi: all EVs reset (−90)');
  });
});
