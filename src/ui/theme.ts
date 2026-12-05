import { readonly, ref } from 'vue';

/** Light/dark choice. "system" follows the device. Kept outside the event log: it's a display setting, not tracker data. */
export const THEME_PREFS = ['system', 'light', 'dark'] as const;
export type ThemePref = (typeof THEME_PREFS)[number];
export type Theme = 'light' | 'dark';

/** Also read by the inline script in index.html, so the first paint already has the right colours. */
export const THEME_KEY = 'ev-tracker-theme';

export const THEME_LABELS: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark' };

export function parsePref(v: string | null | undefined): ThemePref {
  return (THEME_PREFS as readonly string[]).includes(v ?? '') ? (v as ThemePref) : 'system';
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
  return pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;
}

export interface ThemeEnv {
  storage: { getItem(k: string): string | null; setItem(k: string, v: string): void };
  systemDark: () => boolean;
  root: { dataset: Record<string, string | undefined> };
  /** Extra work after each change, e.g. the Android status bar icons. */
  onApply?: (t: Theme) => void;
}

export function createTheme(env: ThemeEnv) {
  const pref = ref<ThemePref>(parsePref(env.storage.getItem(THEME_KEY)));

  function apply(): Theme {
    const t = resolveTheme(pref.value, env.systemDark());
    env.root.dataset.theme = t;
    env.onApply?.(t);
    return t;
  }

  function set(p: ThemePref) {
    pref.value = p;
    try {
      env.storage.setItem(THEME_KEY, p);
    } catch {
      // Storage full or blocked: the choice still applies for this session.
    }
    apply();
  }

  apply();
  return { pref: readonly(pref), set, apply };
}

export type ThemeController = ReturnType<typeof createTheme>;
