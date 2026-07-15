import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Im Dev-Server läuft die App bequem unter "/" (http://localhost:5173/).
// Für den Produktions-Build (GitHub Pages: https://<user>.github.io/masterarbeit/)
// wird der Repository-Name als Basis genutzt. Override jederzeit über VITE_BASE.
export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE ?? (command === 'build' ? '/masterarbeit/' : '/'),
  plugins: [react()],
}))
