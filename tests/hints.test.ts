import { describe, expect, it } from 'vitest';
import { finishHint } from '../src/ui/hints';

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
