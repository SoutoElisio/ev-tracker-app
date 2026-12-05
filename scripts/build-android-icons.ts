/**
 * Builds the Android launcher icons and splash screens from public/icon.svg, the
 * same source as the PWA icons, so the APK and the PWA look the same.
 *
 *   npm run android:icons
 *
 * Writes into android/app/src/main/res:
 *   mipmap-<density>/ic_launcher.png             legacy square icon (Android 7 and older launchers)
 *   mipmap-<density>/ic_launcher_round.png       legacy round icon
 *   mipmap-<density>/ic_launcher_foreground.png  adaptive icon foreground (Android 8+)
 *   values/ic_launcher_background.xml            adaptive icon background color
 *   drawable*\/splash.png                        splash screens, same sizes as before
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const ROOT = join(import.meta.dirname, '..');
const RES = join(ROOT, 'android', 'app', 'src', 'main', 'res');

/** Launcher icon sizes in px: legacy icons are 48dp, adaptive layers 108dp. */
export const DENSITIES = [
  { name: 'mdpi', legacy: 48, adaptive: 108 },
  { name: 'hdpi', legacy: 72, adaptive: 162 },
  { name: 'xhdpi', legacy: 96, adaptive: 216 },
  { name: 'xxhdpi', legacy: 144, adaptive: 324 },
  { name: 'xxxhdpi', legacy: 192, adaptive: 432 },
];

/** The background color of icon.svg (the fill of its first <rect>). */
export function iconColor(svg: string): string {
  const m = svg.match(/<rect[^>]*fill="(#[0-9a-fA-F]{6})"/);
  if (!m) throw new Error('icon.svg: no <rect fill="#rrggbb"> found');
  return m[1]!;
}

/** The glyph of icon.svg: its <g> group (chart, labels, sparkles), centred on GLYPH_CENTER in a 512 box. */
function glyph(svg: string): string {
  const m = svg.match(/<g[\s\S]*<\/g>/);
  if (!m) throw new Error('icon.svg: no <g> glyph group found');
  return m[0]!;
}

const GLYPH_CENTER = { x: 256, y: 262 };
/** Farthest drawn pixel of the glyph from GLYPH_CENTER (stat labels included), measured from the
 *  rendered icon. Re-measure if icon.svg changes, or the adaptive crop may clip the labels. */
const GLYPH_RADIUS = 212;

/** An SVG of the glyph alone on a transparent square, the glyph taking `share` of its width. */
function glyphSvg(svg: string, share: number): string {
  const side = (2 * GLYPH_RADIUS) / share;
  const x = GLYPH_CENTER.x - side / 2;
  const y = GLYPH_CENTER.y - side / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${side} ${side}">${glyph(svg)}</svg>`;
}

const png = (svg: string, size: number) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png();

async function main() {
  const svg = readFileSync(join(ROOT, 'public', 'icon.svg'), 'utf8');
  const color = iconColor(svg);
  const round = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="256" fill="${color}"/>${glyph(svg)}</svg>`;
  // Adaptive icons: launchers crop to a shape inside the middle 66dp of 108dp.
  const foreground = glyphSvg(svg, 66 / 108);

  for (const d of DENSITIES) {
    const dir = join(RES, `mipmap-${d.name}`);
    await png(svg, d.legacy).toFile(join(dir, 'ic_launcher.png'));
    await png(round, d.legacy).toFile(join(dir, 'ic_launcher_round.png'));
    await png(foreground, d.adaptive).toFile(join(dir, 'ic_launcher_foreground.png'));
  }

  writeFileSync(
    join(RES, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${color.toUpperCase()}</color>\n</resources>\n`,
  );

  // Splash: the icon color with the glyph in the middle, keeping each file's size.
  const splashGlyph = glyphSvg(svg, 1);
  for (const dir of readdirSync(RES).filter((d) => d.startsWith('drawable'))) {
    const file = join(RES, dir, 'splash.png');
    if (!existsSync(file)) continue;
    const { width, height } = await sharp(file).metadata();
    const side = Math.round(Math.min(width, height) * 0.4);
    const mark = await png(splashGlyph, side).toBuffer();
    const bg = await sharp({ create: { width, height, channels: 3, background: color } })
      .composite([{ input: mark, gravity: 'center' }])
      .png()
      .toBuffer();
    writeFileSync(file, bg);
  }
  console.log(`Android icons and splash screens written from public/icon.svg (${color}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
