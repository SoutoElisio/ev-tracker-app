import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_AUTHOR, APP_ID, APP_NAME, APP_SHORT_NAME, androidVersionCode } from '../src/appInfo';
import capConfig from '../capacitor.config';

const read = (p: string) => readFileSync(p, 'utf8');
const pkg = JSON.parse(read('package.json')) as { version: string };
const strings = read('android/app/src/main/res/values/strings.xml');
const gradle = read('android/app/build.gradle');

describe('app identity (owner decisions, 5 Dec 2026)', () => {
  it('is named EV Training Ledger, with EV Ledger under the home-screen icon, and never mentions Pokémon', () => {
    expect(APP_NAME).toBe('EV Training Ledger');
    expect(APP_SHORT_NAME).toBe('EV Ledger');
    expect(APP_SHORT_NAME.length).toBeLessThanOrEqual(12);
    expect(`${APP_NAME} ${APP_SHORT_NAME}`).not.toMatch(/pok/i);
  });

  it('uses the same name in the page title, Capacitor and Android (launcher label = short name)', () => {
    expect(read('index.html')).toContain(`<title>${APP_NAME}</title>`);
    expect(capConfig.appName).toBe(APP_NAME);
    expect(strings).toContain(`<string name="app_name">${APP_NAME}</string>`);
    expect(strings).toContain(`<string name="title_activity_main">${APP_SHORT_NAME}</string>`);
  });

  it('credits the creator by pen name in Settings and the page metadata', () => {
    expect(APP_AUTHOR).toBe('LordJokester');
    expect(read('src/ui/views/SettingsView.vue')).toContain('by {{ APP_AUTHOR }} is an unofficial fan project');
    expect(read('index.html')).toContain(`<meta name="author" content="${APP_AUTHOR}" />`);
  });

  it('has its permanent app ID everywhere', () => {
    expect(APP_ID).toBe('io.github.soutoelisio.evtrainingledger');
    expect(capConfig.appId).toBe(APP_ID);
    expect(gradle).toContain(`namespace = "${APP_ID}"`);
    expect(gradle).toContain(`applicationId "${APP_ID}"`);
    expect(strings).toContain(`<string name="package_name">${APP_ID}</string>`);
    const main = read(`android/app/src/main/java/${APP_ID.replaceAll('.', '/')}/MainActivity.java`);
    expect(main).toContain(`package ${APP_ID};`);
  });

  it('the old name and ID are gone from the screens and the Android project', () => {
    for (const f of ['src/ui/App.vue', 'src/ui/views/SettingsView.vue', 'src/store/schema.ts', 'src/ui/backup.ts', 'index.html', 'vite.config.ts']) {
      expect(read(f), f).not.toContain('EV Tracker');
    }
    expect(strings + gradle).not.toContain('evtracker');
  });

  it('is version 0.9.0, and Android takes its version from package.json', () => {
    expect(pkg.version).toBe('0.9.0');
    expect(androidVersionCode('0.9.0')).toBe(900);
    expect(androidVersionCode('1.0.0')).toBe(10000);
    expect(androidVersionCode('1.2.3')).toBe(10203);
    expect(gradle).toContain('package.json');
  });
});

describe('release signing', () => {
  it('reads the key from android/keystore.properties, which git ignores along with key files', () => {
    expect(gradle).toContain("rootProject.file('keystore.properties')");
    expect(gradle).toContain('signingConfig signingConfigs.release');
    const ignore = read('.gitignore');
    for (const p of ['android/keystore.properties', '*.jks', '*.keystore']) expect(ignore).toContain(p);
  });
});
