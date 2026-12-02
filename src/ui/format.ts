import type { KoStep } from '../rules/battle';
import { HELD_ITEM_LABELS, STATS, STAT_LABELS, spreadTotal, type EvSpread, type HeldItem, type ItemEffect } from '../rules/types';

/** "2 Atk, 1 Spe" — only the non-zero stats. */
export function yieldText(y: EvSpread): string {
  const parts = STATS.filter((s) => y[s] > 0).map((s) => `${y[s]} ${STAT_LABELS[s]}`);
  return parts.length ? parts.join(', ') : 'nothing';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
}

/** "3 → +8 Power Weight → ×2 Pokérus → 22" for one stat of one KO. */
export function breakdownText(step: KoStep, heldItem: HeldItem): string {
  const parts = [`${step.base}`];
  if (step.power) parts.push(`+${step.power} ${HELD_ITEM_LABELS[heldItem].replace(/ \(.*\)$/, '')}`);
  if (step.machoBrace) parts.push('×2 Macho Brace');
  if (step.pokerus) parts.push('×2 Pokérus');
  return parts.length > 1 ? `${parts.join(' → ')} → ${step.total}` : `${step.total}`;
}

/** Popup text after using an item: which stat changed, by how much, and why it stopped short. */
export function itemResultText(
  name: string,
  effect: ItemEffect,
  requested: number,
  used: number,
  before: EvSpread,
  after: EvSpread,
  caps: { perStat: number; total: number },
): string {
  if (effect.kind === 'reset') {
    const lost = spreadTotal(before);
    return lost ? `${name}: all EVs reset (−${lost})` : `${name}: no effect (no EVs to reset)`;
  }
  const label = STAT_LABELS[effect.stat];
  if (used === 0) {
    const why =
      effect.kind === 'reduce'
        ? `${label} already at 0`
        : before[effect.stat] >= caps.perStat
          ? `${label} already at ${caps.perStat}`
          : `total already at ${caps.total}`;
    return `${name}: no effect (${why}). Nothing logged.`;
  }
  const delta = after[effect.stat] - before[effect.stat];
  const head = `${name} ×${used}: ${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${label}`;
  const full = effect.amount * used;
  let note = '';
  if (Math.abs(delta) < full) {
    note = effect.kind === 'reduce' ? ' (stopped at 0)' : after[effect.stat] >= caps.perStat ? ` (capped at ${caps.perStat})` : ` (${caps.total} total reached)`;
  }
  const unused = requested > used ? `. Only ${used} of ${requested} could be used.` : '';
  return head + note + unused;
}
