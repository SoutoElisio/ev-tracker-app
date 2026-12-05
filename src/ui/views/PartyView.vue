<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { speciesById } from '../../data';
import { HELD_ITEM_LABELS } from '../../rules/types';
import { PARTY_SIZE, useTracker } from '../../store/tracker';
import EvBars from '../components/EvBars.vue';

const tracker = useTracker();
const { party, boxed, rules } = storeToRefs(tracker);
const speciesName = (id: string) => speciesById.get(id)?.name ?? id;
</script>

<template>
  <section>
    <div class="row between mb-3">
      <h2>Party <span class="muted small">({{ party.length }}/{{ PARTY_SIZE }})</span></h2>
      <RouterLink to="/add" class="button primary">＋ Add Pokémon</RouterLink>
    </div>

    <div v-if="!party.length && !boxed.length" class="empty card">
      <p><strong>No Pokémon tracked in {{ rules.name }} yet.</strong></p>
      <p>Add the Pokémon you are EV training, set its target spread, then log battles as you fight.</p>
      <RouterLink to="/add" class="button primary">Add your first Pokémon</RouterLink>
    </div>

    <div v-for="m in party" :key="m.id" class="card party-card" :class="{ fainted: m.fainted }">
      <div class="row between mb-2">
        <RouterLink :to="`/mon/${m.id}`" class="card-link grow">
          <strong>{{ m.nickname }}</strong>
          <span v-if="m.nickname !== speciesName(m.speciesId)" class="muted small"> · {{ speciesName(m.speciesId) }}</span>
        </RouterLink>
        <div class="row wrap justify-end">
          <span v-if="m.heldItem !== 'none'" class="badge accent">{{ HELD_ITEM_LABELS[m.heldItem] }}</span>
          <span v-if="m.pokerus && rules.pokerus" class="badge warn">Pokérus</span>
          <label class="fainted-toggle small">
            <input type="checkbox" :checked="m.fainted" :aria-label="`${m.nickname} fainted`" @change="tracker.setFainted(m.id, ($event.target as HTMLInputElement).checked)" />
            Fainted
          </label>
        </div>
      </div>
      <RouterLink :to="`/mon/${m.id}`" class="card-link bars-link">
        <EvBars :evs="tracker.evsOf(m.id)" :target="m.target" :per-stat-cap="rules.perStatCap" :total-cap="rules.totalCap" />
      </RouterLink>
      <p v-if="m.fainted" class="small muted m-0 mt-2">Fainted: gains no EVs from battles until you untick it.</p>
    </div>

    <template v-if="boxed.length">
      <h3 class="section">Box (not in party, gains nothing from battles)</h3>
      <ul class="list card">
        <li v-for="m in boxed" :key="m.id">
          <RouterLink :to="`/mon/${m.id}`" class="row between card-link">
            <span>{{ m.nickname }}</span>
            <span class="muted small">{{ speciesName(m.speciesId) }} ›</span>
          </RouterLink>
        </li>
      </ul>
    </template>
  </section>
</template>
