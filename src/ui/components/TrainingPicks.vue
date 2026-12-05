<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { STAGE_LABELS, trainingSpecies } from '../../data';
import { STATS, STAT_LABELS, type GameId, type Stat } from '../../rules/types';

/** `needs`: EVs still missing per stat (largest across the party); 0 or absent = none. */
const props = defineProps<{ game: GameId; needs: Partial<Record<Stat, number>> }>();
const emit = defineEmits<{ pick: [speciesId: string] }>();

const neediest = (): Stat => [...STATS].sort((a, b) => (props.needs[b] ?? 0) - (props.needs[a] ?? 0))[0]!;
const stat = ref<Stat>(neediest());
watch(() => props.game, () => (stat.value = neediest()));

const picks = computed(() => trainingSpecies(props.game, stat.value));
const anyNeeds = computed(() => Object.values(props.needs).some((n) => n));
</script>

<template>
  <div class="stack">
    <div class="row wrap" role="tablist" aria-label="Stat to train">
      <button
        v-for="s in STATS"
        :key="s"
        class="chip"
        :class="{ primary: s === stat }"
        role="tab"
        :aria-selected="s === stat"
        @click="stat = s"
      >
        {{ STAT_LABELS[s] }}<span v-if="needs[s]" class="small"> · {{ needs[s] }}</span>
      </button>
    </div>
    <p v-if="anyNeeds" class="small muted">Numbers show the most EVs a party member still needs.</p>

    <ul class="list">
      <li v-for="p in picks" :key="p.speciesId">
        <button class="pick" @click="emit('pick', p.speciesId)">
          <span class="pick-head">
            <strong>{{ p.name }}</strong>
            <span class="pick-yield">+{{ p.yield }} {{ STAT_LABELS[stat] }}</span>
          </span>
          <span v-for="(s, i) in p.spots" :key="i" class="pick-spot">
            <span class="pick-loc">{{ s.location }}<template v-if="s.levels"> · Lv. {{ s.levels }}</template></span>
            <span v-if="s.stage" class="badge">{{ STAGE_LABELS[s.stage] }}</span>
          </span>
        </button>
      </li>
    </ul>
    <p class="small muted">Tap a Pokémon to pick it. Where it appears can depend on the version, weather and time.</p>
  </div>
</template>

<style scoped>
.list li { padding: 0.75rem 0; }
.pick {
  display: flex; flex-direction: column; align-items: stretch; gap: 0.3rem;
  width: 100%; text-align: left; border: 0; border-radius: 0; padding: 0; min-height: 44px; background: transparent;
}
.pick-head { display: flex; justify-content: space-between; align-items: baseline; gap: 0.75rem; margin-bottom: 0.1rem; }
.pick-yield { color: var(--muted); font-size: var(--fs-sm); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pick-spot { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; }
.pick-loc { color: var(--text-2); font-size: var(--fs-sm); line-height: 1.45; }
.pick-spot .badge { flex: none; margin-top: 0.1rem; }
</style>
