import type { CapacitorConfig } from '@capacitor/cli';
import { APP_ID, APP_NAME } from './src/appInfo';

const config: CapacitorConfig = {
  // Reverse-domain id; it becomes the Android package name and can't change after a Play Store release.
  appId: APP_ID,
  appName: APP_NAME,
  webDir: 'dist',
};

export default config;
