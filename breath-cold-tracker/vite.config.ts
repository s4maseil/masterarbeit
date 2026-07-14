import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves this project at https://<user>.github.io/masterarbeit/
// (repository name derived from the git remote). Override via VITE_BASE if needed.
const base = process.env.VITE_BASE ?? '/masterarbeit/'

export default defineConfig({
  base,
  plugins: [react()],
})
