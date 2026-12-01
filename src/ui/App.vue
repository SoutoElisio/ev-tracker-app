<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { games } from '../data';
import { useTracker } from '../store/tracker';
import { toast, clearToast } from './toast';

const tracker = useTracker();
const { game } = storeToRefs(tracker);
</script>

<template>
  <div class="app">
    <header class="topbar">
      <h1>EV Tracker</h1>
      <select v-model="game" aria-label="Game">
        <option v-for="g in games" :key="g.id" :value="g.id">{{ g.name }}</option>
      </select>
    </header>

    <main>
      <RouterView />
    </main>

    <div v-if="toast" class="toast" role="status">
      <span>{{ toast.text }}</span>
      <button v-if="toast.action" @click="toast.action.run(); clearToast()">{{ toast.action.label }}</button>
    </div>

    <nav class="tabs" aria-label="Main">
      <RouterLink to="/"><span class="ico">◎</span>Party</RouterLink>
      <RouterLink to="/log"><span class="ico">＋</span>Log battle</RouterLink>
      <RouterLink to="/history"><span class="ico">↺</span>History</RouterLink>
      <RouterLink to="/settings"><span class="ico">⚙</span>Settings</RouterLink>
    </nav>
  </div>
</template>
