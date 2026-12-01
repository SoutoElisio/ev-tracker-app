<script setup lang="ts">
import { computed } from 'vue';
import { STATS, STAT_LABELS, spreadTotal, type EvSpread } from '../../rules/types';

const props = defineProps<{ evs: EvSpread; target?: EvSpread; perStatCap: number; totalCap: number }>();

const rows = computed(() =>
  STATS.map((s) => {
    const cur = props.evs[s];
    const tgt = props.target?.[s] ?? 0;
    return {
      stat: s,
      label: STAT_LABELS[s],
      cur,
      tgt,
      pct: (cur / props.perStatCap) * 100,
      tgtPct: (tgt / props.perStatCap) * 100,
      done: tgt > 0 && cur >= tgt,
    };
  }),
);
const total = computed(() => spreadTotal(props.evs));
</script>

<template>
  <div class="bars">
    <div v-for="r in rows" :key="r.stat" class="bar" :class="{ done: r.done }">
      <span>{{ r.label }}</span>
      <div class="track" :aria-label="`${r.label} ${r.cur} of ${r.tgt || perStatCap}`">
        <div class="fill" :style="{ width: r.pct + '%', background: `var(--stat-${r.stat})` }" />
        <div v-if="r.tgt" class="target" :style="{ left: `calc(${r.tgtPct}% - 1px)` }" />
      </div>
      <span class="num">{{ r.cur }}<span v-if="r.tgt" class="muted"> / {{ r.tgt }}</span></span>
    </div>
    <div class="row between small muted">
      <span>Total</span>
      <span :style="{ color: total >= totalCap ? 'var(--ok)' : undefined }">{{ total }} / {{ totalCap }}</span>
    </div>
  </div>
</template>
