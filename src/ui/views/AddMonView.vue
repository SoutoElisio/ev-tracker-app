<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { emptySpread, spreadTotal, type EvSpread } from '../../rules/types';
import { useTracker } from '../../store/tracker';
import SpeciesPicker from '../components/SpeciesPicker.vue';
import StatInputs from '../components/StatInputs.vue';
import { TARGET_PRESETS } from '../presets';

const tracker = useTracker();
const { game, rules, party } = storeToRefs(tracker);
const router = useRouter();

const speciesId = ref<string | null>(null);
const nickname = ref('');
const target = ref<EvSpread>(emptySpread());
const startEvs = ref<EvSpread>(emptySpread());
const showStart = ref(false);

const targetTotal = computed(() => spreadTotal(target.value));
const overTotal = computed(() => targetTotal.value > rules.value.totalCap);

function save() {
  if (!speciesId.value || overTotal.value) return;
  const mon = tracker.addMon({
    speciesId: speciesId.value,
    nickname: nickname.value,
    target: target.value,
    startEvs: showStart.value ? startEvs.value : undefined,
  });
  router.replace(`/mon/${mon.id}`);
}
</script>

<template>
  <section class="stack">
    <h2>Add a Pokémon to {{ rules.name }}</h2>
    <div class="card stack">
      <SpeciesPicker v-model="speciesId" :game="game" />
      <label class="field">
        <span>Nickname (optional)</span>
        <input v-model="nickname" maxlength="24" />
      </label>
    </div>

    <div class="card stack">
      <div class="row between">
        <h3>Target spread</h3>
        <span class="small" :style="{ color: overTotal ? 'var(--danger)' : 'var(--muted)' }">{{ targetTotal }} / {{ rules.totalCap }}</span>
      </div>
      <div class="row wrap">
        <button v-for="p in TARGET_PRESETS" :key="p.label" type="button" class="chip" @click="target = { ...emptySpread(), ...p.spread }">
          {{ p.label }}
        </button>
      </div>
      <StatInputs v-model="target" :max="rules.perStatCap" />
      <p v-if="overTotal" class="small" style="color: var(--danger)">The target is over the {{ rules.totalCap }} total.</p>
    </div>

    <div class="card stack">
      <label class="row">
        <input v-model="showStart" type="checkbox" />
        <span>It already has EVs (enter the known EV values for each stat)</span>
      </label>
      <StatInputs v-if="showStart" v-model="startEvs" :max="rules.perStatCap" />
    </div>

    <p v-if="party.length >= 6" class="small muted">Your party is full, so this Pokémon goes to the box.</p>
    <button class="primary block" :disabled="!speciesId || overTotal" @click="save">Save</button>
  </section>
</template>
