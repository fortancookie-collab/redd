import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://fortancookie-collab.github.io',
  base: process.env.SITE_BASE || '/',
  server: { port: 4321 },
  build: { inlineStylesheets: 'auto' },
});
