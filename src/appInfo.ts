/** The app's name, short name and ID: owner decisions of 5 Dec 2026 (see HANDOFF, "Release decisions"). */
export const APP_NAME = 'EV Training Ledger';
/** Under the home-screen icon: some launchers cut labels at about 12 characters. */
export const APP_SHORT_NAME = 'EV Ledger';
/** The creator's pen name (owner decision, 5 Dec 2026): Settings disclaimer, page metadata, store and website credits. */
export const APP_AUTHOR = 'LordJokester';
/** Android package / Capacitor app ID. Permanent once on Google Play. */
export const APP_ID = 'io.github.soutoelisio.evtrainingledger';

/** Android versionCode from a semver version: 0.9.0 -> 900, 1.2.3 -> 10203. Mirrors android/app/build.gradle. */
export function androidVersionCode(version: string): number {
  const [major, minor, patch] = version.split(/[.-]/).map(Number);
  return major! * 10000 + minor! * 100 + patch!;
}
