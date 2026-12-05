<script setup lang="ts">
import { computed, ref } from 'vue';
import { species, speciesById, speciesLabel, type Species } from '../../data';
import { STATS, STAT_LABELS, type GameId } from '../../rules/types';
import { yieldText } from '../format';

const props = defineProps<{ game: GameId; label?: string }>();
const model = defineModel<string | null>({ default: null });

const query = ref('');
const allGames = ref(false);
const open = ref(false);

const selected = computed(() => (model.value ? speciesById.get(model.value) : undefined));


const results = computed<Species[]>(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return [];
  const pool = allGames.value ? species : species.filter((s) => s.games.includes(props.game));
  const byStat = STATS.find((s) => STAT_LABELS[s].toLowerCase() === q);
  return pool
    .filter((s) => (byStat ? s.yield[byStat] > 0 : speciesLabel(s).toLowerCase().includes(q) || String(s.dex) === q))
    .sort((a, b) => (byStat ? b.yield[byStat] - a.yield[byStat] : 0))
    .slice(0, 40);
});

// Not v-model: on Android keyboards each word is an IME composition, and v-model
// waits for it to end (space/Enter), so results never appeared while typing.
function onInput(e: Event) {
  query.value = (e.target as HTMLInputElement).value;
  open.value = true;
}

function choose(s: Species) {
  model.value = s.id;
  query.value = '';
  open.value = false;
}
</script>

<template>
  <div>
    <label class="field">
      <span>{{ label ?? 'Pokémon' }}</span>
      <div v-if="selected && !open" class="row">
        <div class="grow">
          <strong>{{ speciesLabel(selected, game) }}</strong>
          <div class="small muted">#{{ selected.dex }} · {{ yieldText(selected.yield) }}</div>
        </div>
        <button type="button" class="chip" @click="open = true">Change</button>
      </div>
      <input
        v-else
        :value="query"
        type="search"
        placeholder="Name, dex number, or a stat (e.g. Spe)"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        @focus="open = true"
        @input="onInput"
      />
    </label>
    <div v-if="open && results.length" class="picker-results">
      <button v-for="s in results" :key="s.id" type="button" @click="choose(s)">
        <span>{{ speciesLabel(s, allGames ? undefined : game) }} <span class="muted small">#{{ s.dex }}</span></span>
        <span class="small muted">{{ yieldText(s.yield) }}</span>
      </button>
    </div>
    <p v-if="open && query && !results.length" class="small muted">
      No match in this game.
    </p>
    <label v-if="open" class="row small muted" style="margin-top: 0.35rem">
      <input v-model="allGames" type="checkbox" /> Search all Gen 8/9 species, not just this game
    </label>
  </div>
</template>
