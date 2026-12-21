// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],

  // Fallback for local runs: in production vercel.json picks the language of "/".
  redirects: {
    "/": "/es/",
  },

  vite: {
    plugins: [tailwindcss()]
  }
});