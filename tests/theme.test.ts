import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { THEME_KEY, createTheme, parsePref, resolveTheme, type Theme } from '../src/ui/theme';

function env(stored: string | null, systemDark = false) {
  const store = new Map<string, string>(stored === null ? [] : [[THEME_KEY, stored]]);
  const applied: Theme[] = [];
  const root = { dataset: {} as Record<string, string | undefined> };
  const e = {
    storage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    systemDark: () => systemDark,
    root,
    onApply: (t: Theme) => void applied.push(t),
  };
  return { e, store, applied, root, setSystem: (d: boolean) => (systemDark = d) };
}

describe('theme preference', () => {
  it('falls back to System for missing or unknown values', () => {
    expect(parsePref(null)).toBe('system');
    expect(parsePref('sepia')).toBe('system');
    expect(parsePref('dark')).toBe('dark');
  });

  it('System follows the device; Light and Dark ignore it', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('applies the saved choice on start', () => {
    const t = env('dark', false);
    const theme = createTheme(t.e);
    expect(theme.pref.value).toBe('dark');
    expect(t.root.dataset.theme).toBe('dark');
    expect(t.applied).toEqual(['dark']);
  });

  it('saves a new choice and applies it at once', () => {
    const t = env(null, true);
    const theme = createTheme(t.e);
    expect(t.root.dataset.theme).toBe('dark');
    theme.set('light');
    expect(t.store.get(THEME_KEY)).toBe('light');
    expect(t.root.dataset.theme).toBe('light');
  });

  it('re-applies when the device changes, only while on System', () => {
    const t = env(null, false);
    const theme = createTheme(t.e);
    t.setSystem(true);
    theme.apply();
    expect(t.root.dataset.theme).toBe('dark');
    theme.set('light');
    theme.apply();
    expect(t.root.dataset.theme).toBe('light');
  });

  it('index.html sets the theme before the app loads, from the same storage key', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain(`localStorage.getItem('${THEME_KEY}')`);
    expect(html).toContain('dataset.theme');
  });
});
