/**
 * Builds data/species.json from PokéAPI's CSV dataset.
 * Run with: npm run data:species
 *
 * Game availability (approximate, used only to filter search results):
 *  - Sword/Shield: species in the Galar, Isle of Armor or Crown Tundra dex, plus their non-battle forms.
 *  - BDSP: national dex #1-493, default forms only (BDSP has no regional forms).
 *  - Scarlet/Violet: species in the Paldea, Kitakami or Blueberry dex, plus their non-battle forms.
 * Forms whose EV yield equals the default form's are folded into it to keep search short.
 * Regional forms (Alolan, Galarian, Hisuian, Paldean) folded this way are kept as `variants`
 * with their own games, so the app can name them ("Wooper / Paldean Wooper"); regional forms
 * with a different yield get their own entry.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const SOURCE_URL = 'https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv';
const ENGLISH = '9';
const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
const SWSH_LAST_VERSION_GROUP = 22; // the-crown-tundra in version_groups.csv
const DEX = { swsh: ['27', '28', '29'], sv: ['31', '32', '33'] };
const REGIONAL = /-(alola|galar|hisui|paldea)(-|$)/;
const EXCLUDE = /-(gmax|totem|starter|eternamax)$|-cap$|-totem-|pikachu-(rock-star|belle|pop-star|phd|libre|cosplay)/;

type Row = Record<string, string>;

function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header!.map((h, i) => [h, r[i] ?? ''])));
}

async function csv(name: string): Promise<Row[]> {
  const res = await fetch(`${BASE}/${name}.csv`);
  if (!res.ok) throw new Error(`${name}.csv: HTTP ${res.status}`);
  return parseCsv(await res.text());
}

async function main() {
  const [pokemon, stats, speciesNames, forms, formNames, dexNumbers] = await Promise.all([
    csv('pokemon'),
    csv('pokemon_stats'),
    csv('pokemon_species_names'),
    csv('pokemon_forms'),
    csv('pokemon_form_names'),
    csv('pokemon_dex_numbers'),
  ]);

  const speciesName = new Map(
    speciesNames.filter((r) => r.local_language_id === ENGLISH).map((r) => [r.pokemon_species_id!, r.name!]),
  );
  const yields = new Map<string, Record<string, number>>();
  for (const r of stats) {
    const y = yields.get(r.pokemon_id!) ?? {};
    y[STAT_KEYS[Number(r.stat_id) - 1]!] = Number(r.effort);
    yields.set(r.pokemon_id!, y);
  }
  const defaultForm = new Map(forms.filter((f) => f.is_default === '1').map((f) => [f.pokemon_id!, f]));
  const formLabel = new Map(
    formNames.filter((r) => r.local_language_id === ENGLISH).map((r) => [r.pokemon_form_id!, r]),
  );
  const inDex = (dexIds: string[]) =>
    new Set(dexNumbers.filter((r) => dexIds.includes(r.pokedex_id!)).map((r) => r.species_id!));
  const swshSpecies = inDex(DEX.swsh);
  const svSpecies = inDex(DEX.sv);

  const key = (y: Record<string, number>) => STAT_KEYS.map((k) => y[k] ?? 0).join('');
  const defaultYield = new Map(
    pokemon.filter((p) => p.is_default === '1').map((p) => [p.species_id!, key(yields.get(p.id!)!)]),
  );

  type Variant = { name: string; games: string[] };
  const out: { id: string; dex: number; name: string; form?: string; yield: Record<string, number>; games: string[]; variants?: Variant[] }[] = [];
  const foldedVariants = new Map<string, Variant[]>();
  for (const p of pokemon) {
    const speciesId = p.species_id!;
    const isDefault = p.is_default === '1';
    const form = defaultForm.get(p.id!);
    if (!form || form.is_battle_only === '1' || form.is_mega === '1' || EXCLUDE.test(p.identifier!)) continue;
    const y = yields.get(p.id!);
    if (!y) continue;
    const games: string[] = [];
    // Forms introduced after The Crown Tundra (version group 22) can't appear in Sword/Shield.
    const formIntroduced = Number(form.introduced_in_version_group_id);
    if (swshSpecies.has(speciesId) && (isDefault || formIntroduced <= SWSH_LAST_VERSION_GROUP)) games.push('swsh');
    if (isDefault && Number(speciesId) <= 493) games.push('bdsp');
    if (svSpecies.has(speciesId)) games.push('sv');
    if (games.length === 0) continue;

    const base = speciesName.get(speciesId) ?? p.identifier!;
    const label = formLabel.get(form.id!);
    const name = !isDefault && label?.pokemon_name ? label.pokemon_name : base;

    if (!isDefault && key(y) === defaultYield.get(speciesId)) {
      if (REGIONAL.test(p.identifier!)) foldedVariants.set(speciesId, [...(foldedVariants.get(speciesId) ?? []), { name, games }]);
      continue;
    }
    const formName = label?.form_name || undefined;

    out.push({
      id: p.identifier!,
      dex: Number(speciesId),
      name,
      ...(formName ? { form: formName } : {}),
      yield: Object.fromEntries(STAT_KEYS.map((k) => [k, y[k] ?? 0])),
      games,
    });
  }
  for (const entry of out) {
    const def = pokemon.find((p) => p.identifier === entry.id);
    if (def?.is_default !== '1') continue;
    const variants = (foldedVariants.get(def.species_id!) ?? [])
      .map((v) => ({ ...v, games: v.games.filter((g) => entry.games.includes(g)) }))
      .filter((v) => v.games.length);
    if (variants.length) entry.variants = variants;
  }
  out.sort((a, b) => a.dex - b.dex || a.id.localeCompare(b.id));

  const file = {
    source: SOURCE_URL,
    generatedAt: new Date().toISOString().slice(0, 10),
    note: 'Generated by scripts/build-species.ts. Do not edit by hand. Cross-checked against Bulbapedia in tests/data.test.ts.',
    species: out,
  };
  const path = resolve(import.meta.dirname, '../data/species.json');
  writeFileSync(path, JSON.stringify(file, null, 0).replace(/\},\{/g, '},\n{') + '\n');
  const count = (g: string) => out.filter((s) => s.games.includes(g)).length;
  console.log(`Wrote ${out.length} entries to ${path} (swsh ${count('swsh')}, bdsp ${count('bdsp')}, sv ${count('sv')})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
