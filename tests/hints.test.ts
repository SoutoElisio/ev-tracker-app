import { describe, expect, it } from 'vitest';
import { finishHint, fixOvershootHint } from '../src/ui/hints';

describe('finishHint', () => {
  it('combines a vitamin and feathers', () => {
    expect(finishHint(18, 'hp', 'swsh')).toBe('1× HP Up + 8× Health Feather');
  });
  it('feathers only under 10', () => {
    expect(finishHint(2, 'hp', 'sv')).toBe('2× Health Feather');
  });
  it('vitamins only for a multiple of 10', () => {
    expect(finishHint(20, 'spe', 'bdsp')).toBe('2× Carbos');
  });
  it('says so when the game has no +1 item (BDSP)', () => {
    expect(finishHint(3, 'hp', 'bdsp')).toMatch(/no \+1 HP item/);
  });
});

describe('fixOvershootHint', () => {
  it('20 HP with target 4: two berries to 0, then 4 feathers', () => {
    expect(fixOvershootHint(20, 4, 'hp', 'swsh')).toBe('2× Pomeg Berry, then 4× Health Feather');
  });
  it('untargeted stat: berries only', () => {
    expect(fixOvershootHint(20, 0, 'atk', 'sv')).toBe('2× Kelpsy Berry');
  });
  it('lands exactly on target', () => {
    expect(fixOvershootHint(30, 10, 'spe', 'sv')).toBe('2× Tamato Berry');
  });
  it('nothing to fix at or under target', () => {
    expect(fixOvershootHint(4, 4, 'hp', 'sv')).toBe('');
  });
});
