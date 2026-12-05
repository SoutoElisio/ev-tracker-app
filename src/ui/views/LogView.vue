<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { speciesById, speciesLabel } from '../../data';
import { addEvs } from '../../rules/caps';
import { koBreakdown, koGain } from '../../rules/battle';
import { overshootAfter, planKos } from '../../rules/planner';
import { STATS, STAT_LABELS, spreadTotal, type EvSpread, type Stat } from '../../rules/types';
import { useTracker } from '../../store/tracker';
import SpeciesPicker from '../components/SpeciesPicker.vue';
import TrainingPicks from '../components/TrainingPicks.vue';
import { breakdownText, yieldText } from '../format';
import { finishHint } from '../hints';
import { showToast } from '../toast';

const tracker = useTracker();
const { game, party, gainers, rules, lastBattle } = storeToRefs(tracker);

const speciesId = ref<string | null>(null);
const count = ref(1);
const selected = ref<string[]>(gainers.value.map((m) => m.id));
watch(gainers, (g) => (selected.value = g.map((m) => m.id)));

const showSpots = ref(false);
/** Most EVs any gaining member still needs per stat, for "Where to train". */
const needs = computed(() => {
  const out: Partial<Record<Stat, number>> = {};
  for (const m of gainers.value) {
    if (!spreadTotal(m.target)) continue;
    const cur = tracker.evsOf(m.id);
    for (const s of STATS) out[s] = Math.max(out[s] ?? 0, m.target[s] - cur[s]);
  }
  return out;
});
function pickSpot(id: string) {
  speciesId.value = id;
  showSpots.value = false;
}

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
      const over = overshootAfter(before, after, m.target);
      return { id: m.id, name: m.nickname, delta: delta.join(', ') || 'nothing (capped)', over };
    });
});

/** Planner: KOs of the chosen species each party member still needs to reach its target. */
const overshootWarnings = computed(() =>
  preview.value.flatMap((p) => p.over.map((o) => `${p.name}: ${STAT_LABELS[o.stat]} +${o.by} past target`)),
);

const plans = computed(() => {
  const s = sp.value;
  if (!s) return [];
  return party.value
    .filter((m) => spreadTotal(m.target) > 0)
    .map((m) => {
      const perKo = koGain(s.yield, m, rules.value);
      return {
        id: m.id,
        name: m.nickname,
        steps: koBreakdown(s.yield, m, rules.value).map((st) => ({ stat: st.stat, text: breakdownText(st, m.heldItem) })),
        ...planKos(tracker.evsOf(m.id), m.target, perKo, rules.value.perStatCap),
      };
    });
});

function log(id = speciesId.value, n = count.value) {
  if (!id || n < 1 || !selected.value.length) return;
  const before = party.value.reduce((t, m) => t + spreadTotal(tracker.evsOf(m.id)), 0);
  tracker.logBattle(id, n, selected.value);
  const after = party.value.reduce((t, m) => t + spreadTotal(tracker.evsOf(m.id)), 0);
  showToast({
    text: `Logged ${n}× ${speciesLabel(speciesById.get(id)!, game.value)}: +${after - before} EVs across the party`,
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
      <button v-if="last && lastBattle" class="primary block" :disabled="!selected.length" @click="log(lastBattle.speciesId, lastBattle.count)">
        Repeat: {{ lastBattle.count }}× {{ speciesLabel(last, game) }} ({{ yieldText(last.yield) }})
      </button>

      <div class="card stack">
        <SpeciesPicker v-model="speciesId" :game="game" label="Defeated Pokémon" />
        <button class="block" :aria-expanded="showSpots" @click="showSpots = !showSpots">{{ showSpots ? 'Hide training spots' : 'Where to train?' }}</button>
        <TrainingPicks v-if="showSpots" :game="game" :needs="needs" @pick="pickSpot" />
        <div class="row">
          <span class="grow">How many KOs or catches?</span>
          <button class="chip" @click="count = Math.max(1, count - 1)">−</button>
          <input v-model.number="count" type="number" min="1" max="99" style="width: 4.5rem; text-align: center" />
          <button class="chip" @click="count = count + 1">＋</button>
        </div>
      </div>

      <div class="card">
        <h3>Planner</h3>
        <p v-if="!sp" class="small muted">Pick a defeated Pokémon above to see how many KOs each party member still needs.</p>
        <p v-else-if="!plans.length" class="small muted">Set a target spread on a party member to plan its training.</p>
        <ul v-else class="list">
          <li v-for="p in plans" :key="p.id">
            <strong>{{ p.name }}</strong>
            <div v-for="st in p.steps" :key="st.stat" class="breakdown">Per KO, {{ STAT_LABELS[st.stat] }}: {{ st.text }}</div>
            <template v-for="row in p.perStat" :key="row.stat">
              <div class="row between small" style="margin-top: 0.25rem">
                <span>{{ STAT_LABELS[row.stat] }}: {{ row.remaining }} to go</span><strong>{{ row.kos }} KO{{ row.kos === 1 ? '' : 's' }}</strong>
              </div>
              <div v-if="row.overshootBy > 0" class="warn-box" role="alert">
                <template v-if="row.safeKos === 0">
                  <strong>⚠ The next KO overshoots {{ STAT_LABELS[row.stat] }} by {{ row.overshootBy }}.</strong>
                  Only {{ row.remaining }} left, and each KO gives {{ row.perKo }}. Stop defeating {{ speciesLabel(sp, game) }}; finish with {{ finishHint(row.leftover, row.stat, game) }}.
                </template>
                <template v-else>
                  <strong>⚠ {{ row.kos }} KOs overshoot {{ STAT_LABELS[row.stat] }} by {{ row.overshootBy }}.</strong>
                  Stop after {{ row.safeKos }} KO{{ row.safeKos === 1 ? '' : 's' }}, then finish the last {{ row.leftover }} with {{ finishHint(row.leftover, row.stat, game) }}.
                </template>
              </div>
            </template>
            <p v-if="!p.perStat.length" class="small muted" style="margin: 0.25rem 0 0">{{ speciesLabel(sp, game) }} doesn't help any stat that's still short.</p>
            <div v-if="p.overshoot.length" class="warn-box">
              <strong>⚠ Wasted EVs:</strong> each KO also adds {{ p.overshoot.map((s) => STAT_LABELS[s]).join(', ') }}, already at target.
            </div>
          </li>
        </ul>
      </div>

      <div class="card">
        <h3>Who gains EVs</h3>
        <p class="small muted">Every party member that hasn't fainted. Untick one to leave it out of this battle only; mark it fainted on the Party tab to leave it out until you unmark it.</p>
        <ul class="list">
          <li v-for="m in party" :key="m.id">
            <label class="row">
              <input v-model="selected" type="checkbox" :value="m.id" :aria-label="m.nickname" :disabled="m.fainted" />
              <span class="grow" :class="{ muted: m.fainted }">{{ m.nickname }}<span v-if="m.fainted" class="small"> · fainted</span></span>
              <span class="small muted">{{ preview.find((p) => p.id === m.id)?.delta }}</span>
            </label>
            <div v-for="o in preview.find((p) => p.id === m.id)?.over ?? []" :key="o.stat" class="small" style="color: var(--danger)">
              ⚠ Goes {{ o.by }} {{ STAT_LABELS[o.stat] }} past its target
            </div>
          </li>
        </ul>
      </div>

      <div v-if="overshootWarnings.length" class="warn-box" role="alert">
        <strong>⚠ This goes past a target.</strong> Undoing it in the game costs EV-lowering berries.
        <ul style="margin: 0.3rem 0 0; padding-left: 1.1rem">
          <li v-for="w in overshootWarnings" :key="w">{{ w }}</li>
        </ul>
      </div>
      <button class="primary block" :disabled="!sp || !selected.length" @click="log()">
        Log {{ count }}× {{ sp ? speciesLabel(sp, game) : '…' }}
      </button>
      <p class="small muted">Max Raid and Tera Raid battles give no EVs, so don't log those.</p>
    </template>
  </section>
</template>
