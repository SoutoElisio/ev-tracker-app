<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { games } from '../data';
import { useTracker } from '../store/tracker';
import { toast, clearToast } from './toast';
import { APP_NAME } from '../appInfo';
import { IconHistory, IconSettings, IconSwords, IconUsers } from '@tabler/icons-vue';

const tracker = useTracker();
const { game } = storeToRefs(tracker);
</script>

<template>
  <div class="app">
    <header class="topbar">
      <h1>{{ APP_NAME }}</h1>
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
      <RouterLink to="/"><IconUsers class="ico" size="24" stroke="1.75" aria-hidden="true" />Party</RouterLink>
      <RouterLink to="/log"><IconSwords class="ico" size="24" stroke="1.75" aria-hidden="true" />Log battle</RouterLink>
      <RouterLink to="/history"><IconHistory class="ico" size="24" stroke="1.75" aria-hidden="true" />History</RouterLink>
      <RouterLink to="/settings"><IconSettings class="ico" size="24" stroke="1.75" aria-hidden="true" />Settings</RouterLink>
    </nav>
  </div>
</template>
