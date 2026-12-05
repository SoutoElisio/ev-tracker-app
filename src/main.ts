import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './ui/App.vue';
import { router } from './ui/router';
import './ui/style.css';
import './ui/appTheme';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';

createApp(App).use(createPinia()).use(router).mount('#app');

// Browser/PWA only: the Android app ships its files inside the APK, where a
// service worker would only add a risk of serving stale files.
if (!Capacitor.isNativePlatform()) registerSW({ immediate: true });
