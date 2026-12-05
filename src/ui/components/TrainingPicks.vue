<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { STAGE_LABELS, trainingPicks } from '../../data';
import { STATS, STAT_LABELS, type GameId, type Stat } from '../../rules/types';

/** `needs`: EVs still missing per stat (largest across the party); 0 or absent = none. */
const props = defineProps<{ game: GameId; needs: Partial<Record<Stat, number>> }>();
const emit = defineEmits<{ pick: [speciesId: string] }>();

const neediest = (): Stat => [...STATS].sort((a, b) => (props.needs[b] ?? 0) - (props.needs[a] ?? 0))[0]!;
const stat = ref<Stat>(neediest());
watch(() => props.game, () => (stat.value = neediest()));

const picks = computed(() => trainingPicks(props.game, stat.value));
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
    <p v-if="Object.values(needs).some((n) => n)" class="small muted" style="margin: 0">The number on a stat is the most EVs a party member still needs in it.</p>

    <ul class="list">
      <li v-for="(p, i) in picks" :key="i">
        <button class="pick" @click="emit('pick', p.speciesId)">
          <span class="row between" style="width: 100%">
            <strong>{{ p.name }} <span class="muted small">+{{ p.yield }} {{ STAT_LABELS[stat] }}</span></strong>
            <span class="row" style="gap: 0.3rem">
              <span v-if="p.stage" class="badge">{{ STAGE_LABELS[p.stage] }}</span>
              <span v-if="p.agreeing > 1" class="badge accent">{{ p.agreeing }} guides</span>
            </span>
          </span>
          <span class="small">{{ p.location }}<template v-if="p.levels"> · Lv. {{ p.levels }}</template></span>
          <span v-if="p.note" class="small muted">{{ p.note }}</span>
        </button>
        <span class="small muted">
          Source:
          <template v-for="(l, j) in p.links" :key="l.url"><template v-if="j">, </template><a :href="l.url" target="_blank" rel="noopener">{{ l.name }}</a></template>
        </span>
      </li>
    </ul>
    <p class="small muted" style="margin: 0">Tap a Pokémon to pick it. Picks come from EV training guides; where they appear can depend on the version, weather and time.</p>
  </div>
</template>

<style scoped>
.pick {
  display: flex; flex-direction: column; align-items: flex-start; gap: 0.15rem;
  width: 100%; text-align: left; border: 0; padding: 0.2rem 0; min-height: 44px; background: transparent;
}
</style>
