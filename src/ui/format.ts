import { STATS, STAT_LABELS, type EvSpread } from '../rules/types';

/** "2 Atk, 1 Spe" — only the non-zero stats. */
export function yieldText(y: EvSpread): string {
  const parts = STATS.filter((s) => y[s] > 0).map((s) => `${y[s]} ${STAT_LABELS[s]}`);
  return parts.length ? parts.join(', ') : 'nothing';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
}
