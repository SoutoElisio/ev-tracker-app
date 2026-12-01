<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { gameName } from '../../data';
import { STATS, STAT_LABELS, type EvEvent } from '../../rules/types';
import { useTracker } from '../../store/tracker';
import { formatDate } from '../format';

const tracker = useTracker();
const { events } = storeToRefs(tracker);
const newestFirst = computed(() => [...events.value].reverse());
const nick = (id: string) => tracker.getMon(id)?.nickname ?? 'deleted';

function describe(e: EvEvent): string {
  switch (e.kind) {
    case 'battle':
      return `${e.count}× ${e.speciesName} defeated · ${e.members.map((m) => nick(m.monId)).join(', ')}`;
    case 'item':
      return `${e.itemName} ×${e.count} on ${nick(e.monId)}`;
    case 'set':
      return `EVs set for ${nick(e.monId)}: ${STATS.filter((s) => e.evs[s]).map((s) => `${e.evs[s]} ${STAT_LABELS[s]}`).join(', ') || 'all 0'}`;
  }
}

function remove(e: EvEvent) {
  if (confirm('Delete this entry? EVs will be recalculated without it.')) tracker.deleteEvent(e.id);
}
</script>

<template>
  <section class="stack">
    <div class="row between">
      <h2>History</h2>
      <button :disabled="!events.length" @click="tracker.undo()">↺ Undo last</button>
    </div>
    <p class="small muted">EVs are always recalculated from this list. Deleting an entry fixes everything that came after it.</p>
    <div v-if="!events.length" class="empty card">Nothing logged yet.</div>
    <ul v-else class="list card">
      <li v-for="e in newestFirst" :key="e.id" class="row between">
        <div class="grow">
          <div>{{ describe(e) }}</div>
          <div class="small muted">{{ formatDate(e.at) }}<span v-if="e.kind !== 'set'"> · {{ gameName(e.game) }}</span></div>
        </div>
        <button class="chip" aria-label="Delete entry" @click="remove(e)">✕</button>
      </li>
    </ul>
  </section>
</template>
