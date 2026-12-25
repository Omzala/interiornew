import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** The 3D model and its baked light only work as a set, so their URLs carry a fingerprint of the whole folder. */
const folder = new URL('./public/house/', import.meta.url);
const house = createHash('md5');
for (const name of readdirSync(folder).sort()) house.update(name).update(readFileSync(new URL(name, folder)));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: { 'import.meta.env.HOUSE_VERSION': JSON.stringify(house.digest('hex').slice(0, 8)) },
  build: {
    // three.js lives in its own lazily loaded chunk that only downloads when the 3D house starts.
    chunkSizeWarningLimit: 700,
  },
  // Bundle everything into the prerender build so it runs with plain node.
  ssr: { noExternal: true },
});
