import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: './postcss.config.js',
  },
  esbuild: {
    target: 'es2015',
  },
  define: {
    global: {}
  },
  base: "/",
  build: {
    outDir: "dist",
  },
})
