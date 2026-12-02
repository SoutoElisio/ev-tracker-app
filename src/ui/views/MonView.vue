<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { games, items, rulesById, speciesById } from '../../data';
import { applyItemTimes } from '../../rules/items';
import { remaining } from '../../rules/planner';
import { HELD_ITEMS, HELD_ITEM_LABELS, STATS, STAT_LABELS, spreadTotal, type EvSpread, type GameId, type HeldItem } from '../../rules/types';
import { useTracker } from '../../store/tracker';
import EvBars from '../components/EvBars.vue';
import StatInputs from '../components/StatInputs.vue';
import { TARGET_PRESETS } from '../presets';
import { itemResultText, yieldText } from '../format';
import { fixOvershootHint } from '../hints';
import { showToast } from '../toast';

const props = defineProps<{ id: string }>();
const tracker = useTracker();
const router = useRouter();

const mon = computed(() => tracker.getMon(props.id));
const rules = computed(() => (mon.value ? rulesById[mon.value.game] : rulesById.sv));
const evs = computed(() => tracker.evsOf(props.id));
const sp = computed(() => (mon.value ? speciesById.get(mon.value.speciesId) : undefined));

// A Pokémon belongs to one game. Opening its page selects that game; switching the
// selector away from it afterwards goes back to the new game's party.
if (mon.value && tracker.game !== mon.value.game) tracker.game = mon.value.game;
watch(
  () => tracker.game,
  (g) => {
    if (mon.value && g !== mon.value.game) router.replace('/');
  },
);

const otherGames = computed(() => games.filter((g) => g.id !== mon.value?.game));
const moveTarget = ref<GameId | ''>('');
function move() {
  if (!mon.value || !moveTarget.value) return;
  const to = rulesById[moveTarget.value];
  const notes = [
    mon.value.heldItem === 'macho-brace' && !to.machoBrace ? 'Its Macho Brace will be unequipped.' : '',
    mon.value.pokerus && !to.pokerus ? 'Its Pokérus stays recorded but has no effect there.' : '',
  ].filter(Boolean);
  if (!confirm(`Move ${mon.value.nickname} to ${to.name}? ${notes.join(' ')}`.trim())) return;
  tracker.moveToGame(props.id, moveTarget.value);
  moveTarget.value = '';
  showToast({ text: `${mon.value.nickname} is now in ${to.name}${mon.value.inParty ? '' : ' (in the box: party full)'}.` });
}

const heldItems = computed(() => HELD_ITEMS.filter((h) => h !== 'macho-brace' || rules.value.machoBrace));
const gameItems = computed(() => items.filter((i) => mon.value && i.games.includes(mon.value.game)));
const groups = computed(() =>
  (['vitamin', 'feather', 'mochi', 'berry'] as const)
    .map((g) => ({ group: g, list: gameItems.value.filter((i) => i.group === g) }))
    .filter((g) => g.list.length),
);
const groupLabel = { vitamin: 'Vitamins (+10)', feather: 'Feathers (+1)', mochi: 'Mochi', berry: 'EV-lowering berries (−10)' };
const itemCount = ref(1);

const overRows = computed(() => {
  const m = mon.value;
  if (!m || spreadTotal(m.target) === 0) return [];
  return STATS.filter((s) => evs.value[s] > m.target[s]).map((s) => ({
    stat: s,
    cur: evs.value[s],
    tgt: m.target[s],
    hint: fixOvershootHint(evs.value[s], m.target[s], s, m.game),
  }));
});

const rem = computed(() => (mon.value ? remaining(evs.value, mon.value.target) : null));
const remTotal = computed(() => (rem.value ? spreadTotal(rem.value) : 0));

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
  const item = items.find((i) => i.id === itemId);
  if (!item) return;
  const before = evs.value;
  // Only uses that change something are logged: in the games, a no-effect item isn't consumed.
  const { after, used } = applyItemTimes(before, item.effect, rules.value, itemCount.value);
  if (used > 0) tracker.useItem(props.id, itemId, used);
  const text = itemResultText(name, item.effect, itemCount.value, used, before, after, {
    perStat: Math.min(rules.value.addItemCap, rules.value.perStatCap),
    total: rules.value.totalCap,
  });
  showToast({ text, action: used > 0 ? { label: 'Undo', run: tracker.undo } : undefined }, 5000);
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
    <div class="row" style="align-items: flex-start">
      <RouterLink to="/" class="icon-button" aria-label="Back to party">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </RouterLink>
      <div class="grow">
        <h2>{{ mon.nickname }}</h2>
        <div class="small muted">{{ sp.name }} · #{{ sp.dex }} · {{ mon.inParty ? 'In party' : 'In box' }}</div>
        <span class="badge accent" style="margin-top: 0.3rem">{{ rules.name }}</span>
      </div>
    </div>

    <div class="card stack">
      <EvBars :evs="evs" :target="mon.target" :per-stat-cap="rules.perStatCap" :total-cap="rules.totalCap" />
      <div v-if="overRows.length" class="warn-box warn-amber">
        <strong>Over target</strong> (wasted EVs). To fix:
        <ul style="margin: 0.25rem 0 0; padding-left: 1.1rem">
          <li v-for="o in overRows" :key="o.stat">{{ STAT_LABELS[o.stat] }} {{ o.cur }} → {{ o.tgt }}: {{ o.hint }}</li>
        </ul>
      </div>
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
        <p class="small muted">Enter the known EV values for each stat. This is logged as a correction, so later battles build on it.</p>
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
        <span>Has (or had) Pokérus <span class="small muted">{{ rules.pokerus ? '— doubles battle EVs, even after it is cured' : `— not in ${rules.name}` }}</span></span>
      </label>
      <button class="chip" @click="toggleParty">{{ mon.inParty ? 'Move to box' : 'Add to party' }}</button>
      <div class="row">
        <select v-model="moveTarget" aria-label="Move to another game" class="grow">
          <option value="" disabled>Move to another game…</option>
          <option v-for="g in otherGames" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
        <button class="chip" :disabled="!moveTarget" @click="move">Move</button>
      </div>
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

    <button class="danger block" @click="remove">Delete this Pokémon</button>
  </section>
  <section v-else class="empty">
    <p>That Pokémon no longer exists.</p>
    <RouterLink to="/" class="button">Back to party</RouterLink>
  </section>
</template>
