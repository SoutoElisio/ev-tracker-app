import type { KoStep } from '../rules/battle';
import { HELD_ITEM_LABELS, STATS, STAT_LABELS, type EvSpread, type HeldItem } from '../rules/types';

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
