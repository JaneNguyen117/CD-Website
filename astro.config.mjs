import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://commsdock.com',
  trailingSlash: 'always',
  integrations: [mdx(), sitemap()],
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  build: {
    inlineStylesheets: 'auto',
  },
  vite: {
    // Let the CSS compiler emit both backdrop-filter forms for Safari and modern browsers.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4'] },
    resolve: {
      alias: {
        '~': '/src',
      },
    },
  },
});
