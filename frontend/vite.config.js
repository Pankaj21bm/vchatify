import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  esbuild: {
    target: 'es2015',
  },
  define: {
    global: {}
  },
  // server: {
  //   allowedHosts: ['0885-14-139-241-220.ngrok-free.app'],
  // },
})
