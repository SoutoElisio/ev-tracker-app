import { createRouter, createWebHashHistory } from 'vue-router';
import PartyView from './views/PartyView.vue';

// Hash history: works on GitHub Pages sub-paths and inside the Capacitor WebView without server rewrites.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'party', component: PartyView },
    { path: '/add', name: 'add', component: () => import('./views/AddMonView.vue') },
    { path: '/mon/:id', name: 'mon', component: () => import('./views/MonView.vue'), props: true },
    { path: '/log', name: 'log', component: () => import('./views/LogView.vue') },
    { path: '/history', name: 'history', component: () => import('./views/HistoryView.vue') },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
  ],
});
