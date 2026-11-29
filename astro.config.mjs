import { defineConfig } from 'astro/config';

// The site is fully static. SITE_URL and BASE_PATH are set by the deploy workflow
// (GitHub Pages serves project sites under /<repo>/); locally the site runs at /.
const base = process.env.BASE_PATH ? process.env.BASE_PATH.replace(/\/?$/, '/') : '/';

export default defineConfig({
  srcDir: './site/src',
  publicDir: './site/public',
  outDir: './dist',
  site: process.env.SITE_URL || undefined,
  base,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark-dimmed' }, defaultColor: false },
  },
});
