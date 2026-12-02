<script setup lang="ts">
import { computed } from 'vue';
import { statStatus } from '../../rules/planner';
import { STATS, STAT_LABELS, spreadTotal, type EvSpread } from '../../rules/types';

const props = defineProps<{ evs: EvSpread; target?: EvSpread; perStatCap: number; totalCap: number }>();

const hasTarget = computed(() => !!props.target && spreadTotal(props.target) > 0);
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
      status: statStatus(cur, tgt, hasTarget.value),
    };
  }),
);
const total = computed(() => spreadTotal(props.evs));
</script>

<template>
  <div class="bars">
    <div v-for="r in rows" :key="r.stat" class="bar" :class="r.status">
      <span>{{ r.label }}</span>
      <div class="track" :aria-label="`${r.label} ${r.cur} of ${r.tgt || perStatCap}`">
        <div class="fill" :style="{ width: r.pct + '%', background: `var(--stat-${r.stat})` }" />
        <div v-if="r.tgt" class="target" :style="{ left: `calc(${r.tgtPct}% - 1px)` }" />
      </div>
      <span class="num" :title="r.status === 'over' ? 'Over target' : undefined">{{ r.cur }}</span>
      <span v-if="hasTarget" class="tgt muted"><span>/</span><span>{{ r.tgt }}</span></span>
      <span v-else />
    </div>
    <div class="bar total">
      <span>Total</span>
      <span />
      <span class="num" :style="{ color: total >= totalCap ? 'var(--ok)' : undefined }">{{ total }}</span>
      <span class="tgt muted"><span>/</span><span>{{ totalCap }}</span></span>
    </div>
  </div>
</template>
