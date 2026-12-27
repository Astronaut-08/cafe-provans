import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // nginx з docker compose слухає порт 80 і передає запити на бекенд
      '/api': 'http://localhost',
      '/media': 'http://localhost',
    },
  },
})
