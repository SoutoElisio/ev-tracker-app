# EV Training Ledger

Tracks Pokémon Effort Values (EVs) for **Sword/Shield, Brilliant Diamond/Shining Pearl and Scarlet/Violet** (Gen 8 and Gen 9). It runs in the browser, installs as an offline PWA, and builds as an Android app with Capacitor.

Unofficial fan project, not affiliated with Nintendo, Game Freak, Creatures or The Pokémon Company.

## What it does
- **Party of 6** per game. Each Pokémon has a target spread, a held item (Power items, Macho Brace) and a Pokérus flag.
- **Log battles**: pick the defeated species and the number of KOs. Every non-fainted party member gains EVs with its own modifiers, capped at 252 per stat and 510 in total. A preview shows the gains before you log.
- **Items**: vitamins, feathers, mochi, Fresh-Start Mochi and EV-lowering berries.
- **Planner**: how many KOs of a species each stat still needs, and a warning when it would push a stat past its target.
- **History with undo**: EVs are always recomputed from the event log, so deleting any entry fixes everything after it.
- **Backup**: export and import as JSON. Data stays on the device.

## Commands
| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm test` | Rules, data and store tests |
| `npm run dev` | Dev server at http://localhost:5173 |
| `npm run build` | Typecheck and production build into `dist/` |
| `npm run preview` | Serve the production build (service worker active) |
| `npm run data:species` | Regenerate `data/species.json` from PokéAPI |
| `npm run android:sync` | Build and copy into the Android project |
| `npm run android:open` | Open the Android project in Android Studio |

To get it onto a phone, follow **[docs/ANDROID-GUIDE.md](docs/ANDROID-GUIDE.md)**.

## Layout
```
data/          games.json (rules + sources), items.json, species.json (generated)
scripts/       build-species.ts (PokéAPI → species.json)
src/rules/     pure EV math: caps, KO gain, items, event replay, planner
src/data/      zod-validated loaders for data/
src/store/     Pinia store, save schema, persistence
src/ui/        Vue views and components
tests/         Vitest tests + Bulbapedia cross-check fixture
android/       Capacitor Android project
```
