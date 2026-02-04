import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Resolve superdoc styles
      'superdoc/dist/style.css': path.resolve(__dirname, 'node_modules/superdoc/dist/style.css'),
    },
  },
  optimizeDeps: {
    include: ['superdoc', '@superdoc-dev/template-builder'],
  },
})
