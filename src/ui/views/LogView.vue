<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { speciesById } from '../../data';
import { addEvs } from '../../rules/caps';
import { koGain } from '../../rules/battle';
import { planKos } from '../../rules/planner';
import { STATS, STAT_LABELS, spreadTotal, type EvSpread } from '../../rules/types';
import { useTracker } from '../../store/tracker';
import SpeciesPicker from '../components/SpeciesPicker.vue';
import { yieldText } from '../format';
import { showToast } from '../toast';

const tracker = useTracker();
const { game, party, rules, lastBattle } = storeToRefs(tracker);

const speciesId = ref<string | null>(null);
const count = ref(1);
const selected = ref<string[]>(party.value.map((m) => m.id));
watch(party, (p) => (selected.value = p.map((m) => m.id)));

const sp = computed(() => (speciesId.value ? speciesById.get(speciesId.value) : undefined));
const last = computed(() => (lastBattle.value ? speciesById.get(lastBattle.value.speciesId) : undefined));

/** What each member would end up with, run through the same rules as the real log. */
const preview = computed(() => {
  const s = sp.value;
  if (!s) return [];
  return party.value
    .filter((m) => selected.value.includes(m.id))
    .map((m) => {
      const perKo = koGain(s.yield, m, rules.value);
      let after: EvSpread = tracker.evsOf(m.id);
      const before = after;
      for (let i = 0; i < count.value; i++) after = addEvs(after, perKo, rules.value);
      const delta = STATS.filter((k) => after[k] !== before[k]).map((k) => `+${after[k] - before[k]} ${STAT_LABELS[k]}`);
      return { id: m.id, name: m.nickname, delta: delta.join(', ') || 'nothing (capped)' };
    });
});

/** Planner: KOs of the chosen species each party member still needs to reach its target. */
const plans = computed(() => {
  const s = sp.value;
  if (!s) return [];
  return party.value
    .filter((m) => spreadTotal(m.target) > 0)
    .map((m) => {
      const perKo = koGain(s.yield, m, rules.value);
      return { id: m.id, name: m.nickname, perKo, ...planKos(tracker.evsOf(m.id), m.target, perKo) };
    });
});

function log(id = speciesId.value, n = count.value) {
  if (!id || n < 1) return;
  const before = party.value.reduce((t, m) => t + spreadTotal(tracker.evsOf(m.id)), 0);
  tracker.logBattle(id, n, selected.value);
  const after = party.value.reduce((t, m) => t + spreadTotal(tracker.evsOf(m.id)), 0);
  showToast({
    text: `Logged ${n}× ${speciesById.get(id)?.name}: +${after - before} EVs across the party`,
    action: { label: 'Undo', run: tracker.undo },
  });
}
</script>

<template>
  <section class="stack">
    <h2>Log battle · {{ rules.name }}</h2>

    <div v-if="!party.length" class="card empty">
      <p>Add Pokémon to your party first. Only party members gain EVs.</p>
      <RouterLink to="/add" class="button primary">Add Pokémon</RouterLink>
    </div>

    <template v-else>
      <button v-if="last && lastBattle" class="primary block" @click="log(lastBattle.speciesId, lastBattle.count)">
        Repeat: {{ lastBattle.count }}× {{ last.name }} ({{ yieldText(last.yield) }})
      </button>

      <div class="card stack">
        <SpeciesPicker v-model="speciesId" :game="game" label="Defeated Pokémon" />
        <div class="row">
          <span class="grow">How many KOs or catches?</span>
          <button class="chip" @click="count = Math.max(1, count - 1)">−</button>
          <input v-model.number="count" type="number" min="1" max="99" style="width: 4.5rem; text-align: center" />
          <button class="chip" @click="count = count + 1">＋</button>
        </div>
      </div>

      <div class="card">
        <h3>Who gains EVs</h3>
        <p class="small muted">Every party member that hasn't fainted. Untick fainted ones.</p>
        <ul class="list">
          <li v-for="m in party" :key="m.id">
            <label class="row">
              <input v-model="selected" type="checkbox" :value="m.id" :aria-label="m.nickname" />
              <span class="grow">{{ m.nickname }}</span>
              <span class="small muted">{{ preview.find((p) => p.id === m.id)?.delta }}</span>
            </label>
          </li>
        </ul>
      </div>

      <button class="primary block" :disabled="!sp || !selected.length" @click="log()">
        Log {{ count }}× {{ sp?.name ?? '…' }}
      </button>
      <div class="card">
        <h3>Planner</h3>
        <p v-if="!sp" class="small muted">Pick a defeated Pokémon above to see how many KOs each party member still needs.</p>
        <p v-else-if="!plans.length" class="small muted">Set a target spread on a party member to plan its training.</p>
        <ul v-else class="list">
          <li v-for="p in plans" :key="p.id">
            <div class="row between">
              <strong>{{ p.name }}</strong>
              <span class="small muted">{{ yieldText(p.perKo) }} per KO</span>
            </div>
            <div v-for="row in p.perStat" :key="row.stat" class="row between small">
              <span>{{ STAT_LABELS[row.stat] }}: {{ row.remaining }} to go</span><strong>{{ row.kos }} KOs</strong>
            </div>
            <p v-if="!p.perStat.length" class="small muted">{{ sp.name }} doesn't help any stat that's still short.</p>
            <p v-if="p.overshoot.length" class="small" style="color: var(--danger); margin: 0">
              Also adds EVs to {{ p.overshoot.map((s) => STAT_LABELS[s]).join(', ') }}, already at target.
            </p>
          </li>
        </ul>
      </div>

      <p class="small muted">Max Raid and Tera Raid battles give no EVs, so don't log those.</p>
    </template>
  </section>
</template>
