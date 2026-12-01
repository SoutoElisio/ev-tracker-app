<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { items, rulesById, speciesById } from '../../data';
import { koGain } from '../../rules/battle';
import { planKos, remaining } from '../../rules/planner';
import { HELD_ITEMS, HELD_ITEM_LABELS, STAT_LABELS, spreadTotal, type EvSpread, type HeldItem } from '../../rules/types';
import { useTracker } from '../../store/tracker';
import EvBars from '../components/EvBars.vue';
import SpeciesPicker from '../components/SpeciesPicker.vue';
import StatInputs from '../components/StatInputs.vue';
import { TARGET_PRESETS } from '../presets';
import { yieldText } from '../format';
import { showToast } from '../toast';

const props = defineProps<{ id: string }>();
const tracker = useTracker();
const router = useRouter();

const mon = computed(() => tracker.getMon(props.id));
const rules = computed(() => (mon.value ? rulesById[mon.value.game] : rulesById.sv));
const evs = computed(() => tracker.evsOf(props.id));
const sp = computed(() => (mon.value ? speciesById.get(mon.value.speciesId) : undefined));

const heldItems = computed(() => HELD_ITEMS.filter((h) => h !== 'macho-brace' || rules.value.machoBrace));
const gameItems = computed(() => items.filter((i) => mon.value && i.games.includes(mon.value.game)));
const groups = computed(() =>
  (['vitamin', 'feather', 'mochi', 'berry'] as const)
    .map((g) => ({ group: g, list: gameItems.value.filter((i) => i.group === g) }))
    .filter((g) => g.list.length),
);
const groupLabel = { vitamin: 'Vitamins (+10)', feather: 'Feathers (+1)', mochi: 'Mochi', berry: 'EV-lowering berries (−10)' };
const itemCount = ref(1);

const rem = computed(() => (mon.value ? remaining(evs.value, mon.value.target) : null));
const remTotal = computed(() => (rem.value ? spreadTotal(rem.value) : 0));

// Planner: KOs of a chosen species with this Pokémon's current item and Pokérus.
const planSpecies = ref<string | null>(null);
const plan = computed(() => {
  const s = planSpecies.value ? speciesById.get(planSpecies.value) : undefined;
  if (!s || !mon.value) return null;
  const perKo = koGain(s.yield, { heldItem: mon.value.heldItem, pokerus: mon.value.pokerus }, rules.value);
  return { perKo, ...planKos(evs.value, mon.value.target, perKo) };
});

const editingTarget = ref(false);
const targetDraft = ref<EvSpread>({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
const editingEvs = ref(false);
const evsDraft = ref<EvSpread>({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
watch(editingTarget, (on) => on && mon.value && (targetDraft.value = { ...mon.value.target }));
watch(editingEvs, (on) => on && (evsDraft.value = { ...evs.value }));

function saveTarget() {
  if (spreadTotal(targetDraft.value) > rules.value.totalCap) return;
  tracker.updateMon(props.id, { target: targetDraft.value });
  editingTarget.value = false;
}
function saveEvs() {
  tracker.setEvs(props.id, evsDraft.value);
  editingEvs.value = false;
  showToast({ text: 'EVs corrected.', action: { label: 'Undo', run: tracker.undo } });
}
function use(itemId: string, name: string) {
  const before = spreadTotal(evs.value);
  tracker.useItem(props.id, itemId, itemCount.value);
  const delta = spreadTotal(tracker.evsOf(props.id)) - before;
  showToast({ text: `${name} ×${itemCount.value}: ${delta >= 0 ? '+' : ''}${delta} EVs`, action: { label: 'Undo', run: tracker.undo } });
}
function toggleParty() {
  if (!mon.value) return;
  if (!tracker.setInParty(props.id, !mon.value.inParty)) showToast({ text: 'Party is full (6). Box someone first.' });
}
function remove() {
  if (!mon.value) return;
  if (confirm(`Delete ${mon.value.nickname} and its history? This cannot be undone.`)) {
    tracker.removeMon(props.id);
    router.replace('/');
  }
}
</script>

<template>
  <section v-if="mon && sp" class="stack">
    <div class="row between">
      <div>
        <h2>{{ mon.nickname }}</h2>
        <div class="small muted">{{ sp.name }} · #{{ sp.dex }} · {{ rules.name }} · {{ mon.inParty ? 'In party' : 'In box' }}</div>
      </div>
      <RouterLink to="/" class="button">‹ Back</RouterLink>
    </div>

    <div class="card stack">
      <EvBars :evs="evs" :target="mon.target" :per-stat-cap="rules.perStatCap" :total-cap="rules.totalCap" />
      <p v-if="rem && remTotal > 0" class="small muted">Still needed: {{ yieldText(rem) }}</p>
      <p v-else-if="spreadTotal(mon.target) > 0" class="small" style="color: var(--ok)"><strong>Target reached.</strong></p>
      <div class="row wrap">
        <button class="chip" @click="editingTarget = !editingTarget">Edit target</button>
        <button class="chip" @click="editingEvs = !editingEvs">Correct EVs</button>
      </div>
      <div v-if="editingTarget" class="stack">
        <div class="row wrap">
          <button v-for="p in TARGET_PRESETS" :key="p.label" class="chip" @click="targetDraft = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...p.spread }">{{ p.label }}</button>
        </div>
        <StatInputs v-model="targetDraft" :max="rules.perStatCap" />
        <button class="primary block" :disabled="spreadTotal(targetDraft) > rules.totalCap" @click="saveTarget">Save target ({{ spreadTotal(targetDraft) }}/{{ rules.totalCap }})</button>
      </div>
      <div v-if="editingEvs" class="stack">
        <p class="small muted">Type the EVs the game shows. This is logged as a correction, so later battles build on it.</p>
        <StatInputs v-model="evsDraft" :max="rules.perStatCap" />
        <button class="primary block" @click="saveEvs">Save EVs</button>
      </div>
    </div>

    <div class="card stack">
      <h3>Training setup</h3>
      <label class="field">
        <span>Held item</span>
        <select :value="mon.heldItem" @change="tracker.updateMon(mon.id, { heldItem: ($event.target as HTMLSelectElement).value as HeldItem })">
          <option v-for="h in heldItems" :key="h" :value="h">{{ HELD_ITEM_LABELS[h] }}</option>
        </select>
      </label>
      <label class="row">
        <input type="checkbox" :checked="mon.pokerus" :disabled="!rules.pokerus" @change="tracker.updateMon(mon.id, { pokerus: ($event.target as HTMLInputElement).checked })" />
        <span>Has (or had) Pokérus <span class="small muted">{{ rules.pokerus ? '— doubles battle EVs, even after it is cured' : '— not in this game' }}</span></span>
      </label>
      <button class="chip" @click="toggleParty">{{ mon.inParty ? 'Move to box' : 'Add to party' }}</button>
    </div>

    <div class="card stack">
      <div class="row between">
        <h3>Use items</h3>
        <label class="row small">×<input v-model.number="itemCount" type="number" min="1" max="30" style="width: 4.5rem" /></label>
      </div>
      <div v-for="g in groups" :key="g.group">
        <div class="small muted" style="margin-bottom: 0.35rem">{{ groupLabel[g.group] }}</div>
        <div class="row wrap">
          <button v-for="i in g.list" :key="i.id" class="chip" @click="use(i.id, i.name)">{{ i.name }}</button>
        </div>
      </div>
    </div>

    <div class="card stack">
      <h3>Planner</h3>
      <p class="small muted">Pick a Pokémon to defeat and see how many KOs this one needs, with its current item and Pokérus.</p>
      <SpeciesPicker v-model="planSpecies" :game="mon.game" label="Defeat" />
      <div v-if="plan">
        <p class="small">Each KO gives: <strong>{{ yieldText(plan.perKo) }}</strong></p>
        <ul class="list">
          <li v-for="p in plan.perStat" :key="p.stat" class="row between">
            <span>{{ STAT_LABELS[p.stat] }}: {{ p.remaining }} to go</span><strong>{{ p.kos }} KOs</strong>
          </li>
        </ul>
        <p v-if="!plan.perStat.length" class="small muted">This Pokémon doesn't help any stat that is still short.</p>
        <p v-if="plan.overshoot.length" class="small" style="color: var(--danger)">
          Also adds EVs to {{ plan.overshoot.map((s) => STAT_LABELS[s]).join(', ') }}, which are already at target.
        </p>
      </div>
    </div>

    <button class="danger block" @click="remove">Delete this Pokémon</button>
  </section>
  <section v-else class="empty">
    <p>That Pokémon no longer exists.</p>
    <RouterLink to="/" class="button">Back to party</RouterLink>
  </section>
</template>
