import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config';

// Web icons from public/icon.svg: npm run pwa:icons. The padded icons (maskable, Apple)
// get the icon's own navy behind them instead of the generator's default white.
const BG = '#13307a';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...preset,
    maskable: { ...preset.maskable, resizeOptions: { ...preset.maskable.resizeOptions, background: BG } },
    apple: { ...preset.apple, resizeOptions: { ...preset.apple.resizeOptions, background: BG } },
  },
  images: ['public/icon.svg'],
});
