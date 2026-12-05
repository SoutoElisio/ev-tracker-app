<script setup lang="ts">
import { computed, ref } from 'vue';
import { SOURCE_LABELS, gamesData, speciesData, unverifiedRules } from '../../data';
import { useTracker } from '../../store/tracker';
import { showToast } from '../toast';
import { backupFileName, saveBackup } from '../backup';
import { Capacitor } from '@capacitor/core';
import { appTheme } from '../appTheme';
import { APP_AUTHOR, APP_NAME } from '../../appInfo';
import { feedbackUrl } from '../feedback';
import { THEME_LABELS, THEME_PREFS } from '../theme';

const tracker = useTracker();
const unverified = unverifiedRules();
const importText = ref('');
const version = __APP_VERSION__;
const buildTime = __BUILD_TIME__;
const feedbackLink = computed(() => feedbackUrl(tracker.rules.name, `${version} (${buildTime})`));

const saveLabel = Capacitor.isNativePlatform() ? 'Save backup file' : 'Download backup';

async function download() {
  try {
    await saveBackup(tracker.exportJson(), backupFileName());
  } catch (e) {
    showToast({ text: `Couldn't save the backup: ${(e as Error).message}. Use Copy backup instead.` }, 6000);
  }
}
async function copy() {
  await navigator.clipboard.writeText(tracker.exportJson());
  showToast({ text: 'Backup copied to the clipboard.' });
}
async function importFile(ev: Event) {
  const file = (ev.target as HTMLInputElement).files?.[0];
  if (file) doImport(await file.text());
}
function doImport(text: string) {
  if (!confirm('Replace everything in the app with this backup?')) return;
  try {
    tracker.importJson(text);
    importText.value = '';
    showToast({ text: 'Backup restored.' });
  } catch (e) {
    showToast({ text: (e as Error).message }, 6000);
  }
}
function reset() {
  if (confirm('Delete all Pokémon and history? This cannot be undone. Export a backup first if unsure.')) tracker.resetAll();
}
</script>

<template>
  <section class="stack">
    <h2>Settings</h2>

    <div class="card stack">
      <h3>Backup</h3>
      <p class="small muted">Your data lives only on this device. Export a backup before clearing browser data or switching phones.</p>
      <div class="row wrap">
        <button class="primary" @click="download">{{ saveLabel }}</button>
        <button @click="copy">Copy backup</button>
      </div>
      <label class="field"><span>Restore from a file</span><input type="file" accept="application/json,.json" @change="importFile" /></label>
      <label class="field"><span>…or paste a backup</span><textarea v-model="importText" rows="3" /></label>
      <button :disabled="!importText" @click="doImport(importText)">Restore pasted backup</button>
    </div>

    <div class="card stack">
      <h3>Appearance</h3>
      <p class="small muted">System follows your phone's light or dark mode.</p>
      <div class="row wrap" role="group" aria-label="Theme">
        <button
          v-for="p in THEME_PREFS"
          :key="p"
          :class="{ primary: appTheme.pref.value === p }"
          :aria-pressed="appTheme.pref.value === p"
          @click="appTheme.set(p)"
        >
          {{ THEME_LABELS[p] }}
        </button>
      </div>
    </div>

    <div class="card stack">
      <h3>Feedback</h3>
      <p class="small muted">Found a wrong number or something confusing? Tell us in a short, anonymous form. The game and app version are filled in for you.</p>
      <a class="button" :href="feedbackLink" target="_blank" rel="noopener">Send feedback</a>
    </div>

    <div class="card stack">
      <h3>Privacy</h3>
      <p class="small muted">The app collects nothing: no account, no tracking, no ads. Your Pokémon and history stay on this device. Nothing leaves it unless you export a backup or send feedback yourself.</p>
    </div>

    <div class="card">
      <template v-if="unverified.length">
        <h3>Rules awaiting cross-reference</h3>
        <p class="small muted">Checked and in use, but still being cross-referenced with a second source.</p>
        <ul class="small">
          <li v-for="u in unverified" :key="u">{{ u }}</li>
        </ul>
      </template>
      <h3>Assumptions</h3>
      <ul class="small">
        <li v-for="a in gamesData.assumptions" :key="a">{{ a }}</li>
      </ul>
    </div>

    <div class="card small">
      <h3>Sources</h3>
      <p>
        EV yields: <a :href="speciesData.source" target="_blank" rel="noopener">PokéAPI</a> ({{ speciesData.species.length }} entries, {{ speciesData.generatedAt }}),
        cross-checked against Bulbapedia.
      </p>
      <p class="inline-links">
        Rules (Bulbapedia):
        <a v-for="(url, key) in gamesData.sources" :key="key" :href="url" target="_blank" rel="noopener">{{ SOURCE_LABELS[key] ?? key }}</a>
      </p>
      <p>Icons: <a href="https://tabler.io/icons" target="_blank" rel="noopener">Tabler Icons</a> (MIT licence, © Paweł Kuna).</p>
      <p class="muted">
        {{ APP_NAME }} {{ version }} (built {{ buildTime }}) by {{ APP_AUTHOR }} is an unofficial fan project. It is not affiliated with or endorsed by Nintendo, Game Freak, Creatures or The Pokémon Company.
        Pokémon and its names are trademarks of their owners.
      </p>
    </div>

    <button class="danger block" @click="reset">Delete all data</button>
  </section>
</template>
