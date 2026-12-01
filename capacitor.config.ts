import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Reverse-domain id; it becomes the Android package name and can't change after a Play Store release.
  // Placeholder until the app is named (open decision in the plan doc).
  appId: 'io.github.evtracker.app',
  appName: 'EV Tracker',
  webDir: 'dist',
};

export default config;
