import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Gera os ícones PNG do PWA a partir de public/icon.svg:  npm run icons
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0a0a0a' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0a0a0a' } },
  },
  images: ['public/icon.svg'],
})
