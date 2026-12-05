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
          <span class="row between" style="width: 100%">
            <strong>{{ p.name }} <span class="muted small">+{{ p.yield }} {{ STAT_LABELS[stat] }}</span></strong>
            <span v-if="p.stage" class="badge">{{ STAGE_LABELS[p.stage] }}</span>
          </span>
          <span v-for="(s, i) in p.spots" :key="i" class="spot small">
            <span>{{ s.location }}<template v-if="s.levels"> · Lv. {{ s.levels }}</template><span v-if="s.stage && !p.stage" class="muted"> · {{ STAGE_LABELS[s.stage] }}</span></span>
            <span v-if="s.note" class="muted">{{ s.note }}</span>
          </span>
        </button>
      </li>
    </ul>
    <p class="small muted">Tap a Pokémon to pick it. Where it appears can depend on the version, weather and time.</p>
  </div>
</template>

<style scoped>
.pick {
  display: flex; flex-direction: column; align-items: flex-start; gap: 0.25rem;
  width: 100%; text-align: left; border: 0; padding: 0.2rem 0; min-height: 44px; background: transparent;
}
.spot { display: flex; flex-direction: column; }
</style>
