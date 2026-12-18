# Handoff: EV Training Ledger

Last updated: 2026-12-01 (session 1, MVP build + PWA published).

## State
The MVP works end to end in the browser and as an installable offline PWA. **Live at https://soutoelisio.github.io/ev-tracker-app/** (repo `SoutoElisio/ev-tracker-app`, public, no license yet: all rights reserved until the owner decides). Every push to `main` runs the tests and redeploys. The owner installed it on their Android phone and confirmed it works offline. The Capacitor Android project is generated and syncs, but **no APK has been built yet**, because Android Studio and the JDK are not installed on this PC. The owner is new to mobile builds; `docs/ANDROID-GUIDE.md` is their step-by-step playbook.

Stack: Vue 3, Vite 8, TypeScript 6 (pinned to 6 because `vue-tsc` needs the JS compiler API, which TS 7 drops), Pinia, vue-router (hash mode), zod, vite-plugin-pwa, Vitest, Capacitor 9.

## Design in one paragraph
State is an **event log** (`battle`, `item`, `set`). EVs are never stored. `replay()` in `src/rules/engine.ts` folds the log through pure rule functions. Each battle event snapshots the yield and every member's held item and Pokérus at the time, so editing a Pokémon later never rewrites history. Undo means dropping the last event. Game rules come from `data/games.json` (each with a source and `verified` flag); the engine never hardcodes them.

## Verified this session (Gate 1 and Gate 2 of the plan doc)
- **Gate 1, data:** all 994 species/forms in `data/species.json` (PokéAPI) match Bulbapedia's Gen IX yield list, pinned in `tests/fixtures/bulbapedia-yields.txt`. Bulbapedia's Gen VIII list matches Gen IX for every SwSh/BDSP species; the only differences are #899–904, which come from Legends: Arceus.
- **Gate 2, rules:** 42 tests: caps in stat order, Power item +8, Pokérus ×2, Macho Brace ×2 (Gen 8 only), KO-by-KO capping, items, undo, store persistence and backup.
- From Bulbapedia (read in a browser; automated fetches get 403): 252/510 caps; vitamins +10 up to 252 from Gen 8; feathers +1; berries −10 from Gen 5; Power items +8 from Gen 7, doubled by Pokérus; **no Pokérus in SV**; Macho Brace unobtainable in SV; Max Raids give no EVs; Fresh-Start Mochi resets; mochi +10; with the always-on Exp. Share, every non-fainted party member gets the full EVs.
- In the browser (production build, mobile viewport): 3 KOs of Dreepy with Power Anklet = +27 Spe; 30 Carbos clamp at 252; undo; the app reloads with the server stopped, served by the service worker.

## Confirmed by the owner (4 Dec 2026)
- Pokérus exists in SwSh and BDSP and doubles EVs, as in earlier games.
- BDSP vitamins go up to 252 (the 100 limit was Gen 3 to 7 only).
- No feathers in BDSP. The six EV-lowering berries are in all three games.
- Berries take 10 EVs each in all three games, BDSP included. "First berry drops a stat to 100" was Generation IV only (Bulbapedia, Pomeg Berry); some BDSP guides (PokéJungle) repeat it by mistake.
- No rules are left unverified; Settings hides the "awaiting cross-reference" list while it is empty. A new rule that isn't confirmed gets `"verified": false` and shows up there again.

## Release decisions (owner, 5 Dec 2026)
- **Name: EV Training Ledger.** It contains no "Pokémon" (store takedown risk). Store and site descriptions say "EV tracker" so searches still find it. No other app with this name was found on 5 Dec 2026; the nearest are "EV Training Tracker" (an itch.io fan beta) and "EV Logger" (a car-charging app).
- **App ID: `io.github.soutoelisio.evtrainingledger`.** It's based on the owner's GitHub account, which they control. It is permanent once the app is on Google Play. Changing it from the placeholder makes Android treat the app as a new one: export a backup from the old app first, then uninstall it.
- **Licence: all rights reserved.** There is no LICENSE file, on purpose.
- **Release candidate:** version 0.9.0, one number for web and Android (from `package.json`). Testers use the website or a signed release APK attached to a GitHub release. No Play Store yet.
- **RC 0.9.0 built (5 Dec 2026):**
  - The name is applied everywhere and defined once in `src/appInfo.ts` (`APP_NAME`, `APP_SHORT_NAME`, `APP_ID`).
  - The app ID is switched, and the Java package moved to `io/github/soutoelisio/evtrainingledger`.
  - There is one version for web and Android. `android/app/build.gradle` reads `package.json`; versionCode = major×10000 + minor×100 + patch, so 0.9.0 is 900.
  - Tab bar uses Tabler Icons (`@tabler/icons-vue`, MIT, credited in Settings → Sources).
  - Settings has Feedback (the pre-filled form link, `src/ui/feedback.ts`) and Privacy cards.
  - Release signing reads `android/keystore.properties`. It's git-ignored, as are `*.jks` and `*.keystore`.
  - `tests/app-identity.test.ts` keeps the name, ID, version and signing setup consistent.
  - The storage keys still say `ev-tracker` on purpose: renaming them would lose saved data.
  - The top-bar title stays on one line. On narrow phones the game picker cuts "Brilliant Diamond / Shining Pearl" short.
- **Next (owner):** `docs/ANDROID-GUIDE.md` Part 5. Create and back up the signing key, build the signed APK, move your own data from the old "EV Tracker" app, then publish the GitHub pre-release v0.9.0 and invite testers.
- **Creator credit: LordJokester** (the owner's pen name). It appears in the Settings disclaimer ("EV Training Ledger 0.9.0 (built ...) by LordJokester is an unofficial fan project...") and in `<meta name="author">`, from `APP_AUTHOR` in `src/appInfo.ts`. Store and website credits use the same name. Ko-fi also uses LordJokester; that isn't app work. The repo, the GitHub account and the app ID stay as they are: the owner has no reason to keep the names apart.
- **Home-screen label: EV Ledger.** It's the short name: PWA `short_name` and the Android launcher label. Pixel launchers and Chrome shortcuts cut labels to about 12 characters. "EV Training Ledger" stays everywhere else: install screen, top bar, Settings, store page.
- **Beta testers: Android only** (the APK or the website). iPhone/Safari comes after 1.0.
- **Feedback: a Google Form** the owner creates. It asks what happened, which game, and what was expected versus what the app showed. It is anonymous and doesn't collect email addresses. A "Send feedback" link in Settings opens it; the owner supplies the form URL.
- **Ready for 1.0 when** at least 10 testers have each finished a full EV spread in the real game with every in-game number matching the app, and no open bug loses data or gives wrong EVs.
- **Signed release APK:** the owner creates and keeps the signing key (password included). It must be backed up in two places, because a lost key means the app can never be updated. Steps go in `docs/ANDROID-GUIDE.md`.

## Out of scope
- Poké Jobs (SwSh): players using them for EVs follow a guide already, so there's nothing to track by hand.

## Known gaps / next sessions (suggested order)
1. Release candidate 0.9.0: the owner runs guide Part 5 (signing key, signed APK, data move, GitHub pre-release), then the beta (Gate 3).
2. Training picks: more guides per game would strengthen the ranking (BDSP has Game8 plus SegmentNext, which mostly copies Game8; PokéJungle's BDSP guide is behind a bot check). Owner may name guides they trust.
3. Beta (Gate 3): 10 testers log a full spread.
4. Later: earlier generations (one module each), the happiness tracker, monetization, and the Play Store (guide Part 4).
5. **After 1.0: language option** (owner, 18 Dec 2026). Settings gets System / English / Português (Brazil), built like the theme choice.
   - **Portuguese first.** Scarlet/Violet has nine languages and Portuguese isn't one (Bulbapedia), so translate only the app's own text and keep game terms (Pokémon, items, stats, locations) in English to match the game. About 110 on-screen strings (600 words), plus the messages built in code.
   - **Other languages only with demand and a fluent reviewer.** Their players see translated game terms. PokéAPI's CSVs have all 1,025 species names and the 32 items checked in ja, fr, de, es, it, ko, zh-hans and zh-hant. The 57 training locations are our own English wording and need official place names by hand. Spanish and Italian are cheapest: only 21 species names differ from English.
   - Not before the beta: features are frozen and text may still change. If the owner adds "Which language do you play in?" to the feedback form, use the answers to pick what follows Portuguese.

## Game model
Each Pokémon belongs to one game (`mon.game`), like a real save file. Its page shows that game as a badge, selects it in the header when opened, and returns to the party if the header changes. "Move to another game" works like a HOME transfer: Pokérus stays recorded (dormant where the game lacks it), a Macho Brace is unequipped where it doesn't exist, and past battles keep their original game's rules. The Planner lives on the Log battle tab, above "Who gains EVs": it shows each KO's breakdown (`koBreakdown()`) and warns loudly when the next KO or the full KO count overshoots a target (cap-absorbed gains don't count), suggesting an exact finish with +10/+1 items the game has. Log battle also flags overshoots before logging.

## Gotchas
- Species search reads the input on every keystroke (`@input`), not `v-model`: Android keyboards hold words in IME composition, which `v-model` waits out.
- No mention of the AI assistant used to build this anywhere in the repo: no links, no co-author commit trailers. Its working files are untracked and hidden via `.git/info/exclude`.
- Settings shows rules and assumptions in minimal form ("Game: Rule"), with no research notes.
- `data/species.json` is generated: fix `scripts/build-species.ts`, don't hand-edit the JSON. Game availability per species is approximate (used only to filter search; the picker has "search all").
- The service worker registers only outside Capacitor (`src/main.ts`).
- esbuild's install script is allowed via `allowScripts` in package.json (npm 11).
- Git identity is set locally in this repo only.
- Icon (5 Dec 2026, owner's pick): a navy stat hexagon in `public/icon.svg` (#13307a, also the PWA theme colour). HP is at the top, then Atk, Def, Spe, SpD, SpA clockwise; Atk and Spe are maxed, with a gold sparkle at each of their corners (sparkle = 252, as in Scarlet/Violet). Every icon is generated from that file: web icons with `npm run pwa:icons` (`pwa-assets.config.ts` gives the padded maskable/Apple icons a navy background, not white), and Android launcher icons and splash screens with `npm run android:icons` (`scripts/build-android-icons.ts`). After changing the SVG, re-measure `GLYPH_RADIUS` in that script (labels included) so Android's round crop doesn't clip a label. Then run `npm run android:sync`. Don't edit the generated PNGs by hand. The labels are SVG text in a system font (Segoe UI or Roboto); the PNGs are rendered on this PC.
- Backups in the APK go through `src/ui/backup.ts`: Android WebView ignores `<a download>`, so the app writes the file to the cache folder (`@capacitor/filesystem`) and opens the share sheet (`@capacitor/share`).
- `@capacitor/filesystem` compiles with a Java 21 toolchain, but Android Studio bundles a newer Java. `android/settings.gradle` applies the foojay toolchain resolver so Gradle downloads Java 21 itself on the first build.
- "Fainted" (`mon.fainted`) is set on the party card and stays until the player unticks it; boxing or moving games doesn't clear it. `logBattle` never gives EVs to a fainted Pokémon, even when it is passed explicitly. Older saves without the field load as not fainted (zod default).
- "Where to train?" in Log battle reads `data/training-spots.json`: hand-written from EV training guides (sources listed in the file, read in the built-in browser where sites block automated fetches). Each pick lists the guides that name it; `trainingPicks()` ranks by how many guides name the species for that stat, then stage, then yield. The UI uses `trainingSpecies()` (one entry per species with all its spots) and shows no sources or guide counts: owner's minimal-information rule. Sources stay in the data for the tests and future checks. Yields come from `species.json`, and `tests/spots.test.ts` rejects a pick whose species doesn't give that stat or isn't in that game (it caught SegmentNext listing Girafarig under Sp. Def). Only record a stage (`early`/`mid`/`late`/`postgame`) or level range a guide actually states.
- Regional forms: `build-species.ts` folds a regional form (Alolan/Galarian/Hisuian/Paldean) into its species when the yield is identical and keeps it under `variants` with its own games; `speciesLabel(sp, game)` shows "Wooper / Paldean Wooper" wherever a defeated species is named (picker, Log battle, training spots, battle history). A regional form with a different yield (Galarian Meowth, Paldean Tauros) is its own entry. Variant game availability uses the same approximation as species (Hisuian forms count for SV because the species is in its dex).
- Training spots carry no tips or notes, only location, stage and levels when a guide states them (owner's call).
- Styling lives in `src/ui/style.css`. Use its tokens: type scale `--fs-xs` (0.75rem) to `--fs-xl` (1.25rem), colours `--text`, `--text-2` (secondary body text), `--muted`, `--accent-fill` (behind white text), `--danger`, `--ok`. Don't add inline `style="..."`; use the utility classes there (`mt-1`, `mb-2`, `section`, `text-danger`, `bullets`, `count-input`, ...). Only data-driven `:style` bindings (bar widths in `EvBars.vue`) stay inline. Check new colours for WCAG AA (4.5:1 for text) in both themes: white on `--accent-fill` is 4.63:1; dark `--danger` on a card is 5.16:1.
- Training-spot rows: name and yield on the first line, then one line per spot with its stage label on the right. A species with spots at different stages (Girafarig in SV) shows a label per spot.
- Theme: Settings → Appearance offers System / Light / Dark (`src/ui/theme.ts`, wired up in `src/ui/appTheme.ts`). The choice is a display setting, so it lives in its own localStorage key (`ev-tracker-theme`), not in the event log or backups. The dark colours apply via `:root[data-theme='dark']` in `style.css`, never a `prefers-color-scheme` media query. A small inline script in `index.html` sets `data-theme` before the first paint so there's no flash; keep it in step with `resolveTheme()` (a test checks it reads the same key). In the APK, `@capacitor/status-bar` switches the status bar icons to match.
