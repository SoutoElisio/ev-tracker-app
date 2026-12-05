import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { createTheme } from './theme';

const media = window.matchMedia('(prefers-color-scheme: dark)');

/** The app's one theme controller: applies the saved choice and follows the device while on "System". */
export const appTheme = createTheme({
  storage: window.localStorage,
  systemDark: () => media.matches,
  root: document.documentElement,
  onApply: (t) => {
    // Style.Dark = light icons, for a dark top bar.
    if (Capacitor.isNativePlatform()) StatusBar.setStyle({ style: t === 'dark' ? Style.Dark : Style.Light }).catch(() => {});
  },
});

media.addEventListener('change', () => appTheme.apply());
