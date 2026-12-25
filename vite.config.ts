import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Muss dem Repository-Namen entsprechen (Groß-/Kleinschreibung zählt),
  // weil GitHub Pages die App unter /Packliste/ ausliefert.
  base: '/Packliste/',
  plugins: [react(), tailwindcss()],
  test: { include: ['src/**/*.test.{ts,tsx}'] },
})
