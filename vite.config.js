import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1000,
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://srujaatrans-server.onrender.com',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'https://srujaatrans-server.onrender.com',
        changeOrigin: true,
      },
    },
  },
})
