import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Muss dem Repository-Namen entsprechen (Groß-/Kleinschreibung zählt),
  // weil GitHub Pages die App unter /Packliste/ ausliefert.
  base: '/Packliste/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt": Eine neue Version lädt erst nach Zustimmung, damit kein halb ausgefülltes Formular verloren geht
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Packliste',
        short_name: 'Packliste',
        description: 'Passende Packlisten für deine Reisen, auch offline',
        lang: 'de',
        display: 'standalone',
        background_color: '#ece9e0',
        theme_color: '#ece9e0',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.{ts,tsx}'] },
})
