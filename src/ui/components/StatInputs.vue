<script setup lang="ts">
import { STATS, STAT_LABELS, type EvSpread } from '../../rules/types';

defineProps<{ max: number }>();
const model = defineModel<EvSpread>({ required: true });

function set(stat: keyof EvSpread, raw: string) {
  const n = Math.max(0, Math.min(Number.parseInt(raw, 10) || 0, 252));
  model.value = { ...model.value, [stat]: n };
}
</script>

<template>
  <div class="statgrid">
    <label v-for="s in STATS" :key="s" class="field">
      <span>{{ STAT_LABELS[s] }}</span>
      <input type="number" inputmode="numeric" min="0" :max="max" :value="model[s]" @change="set(s, ($event.target as HTMLInputElement).value)" />
    </label>
  </div>
</template>
