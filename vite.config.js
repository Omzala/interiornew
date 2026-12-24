import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js lives in its own lazily loaded chunk that only downloads when the 3D house starts.
    chunkSizeWarningLimit: 700,
  },
  // Bundle everything into the prerender build so it runs with plain node.
  ssr: { noExternal: true },
})
