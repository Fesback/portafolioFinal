// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://sebastianbismarck.dev',
  integrations: [
    sitemap(),
    icon({
      include: {
        lucide: ['arrow-up-right', 'arrow-right', 'arrow-down', 'mail', 'github', 'linkedin', 'menu', 'x', 'play', 'pause', 'rotate-ccw', 'plus', 'minus', 'file-text', 'external-link'],
        'simple-icons': ['github', 'linkedin'],
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    inlineStylesheets: 'auto',
  },
});
