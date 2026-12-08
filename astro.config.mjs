// @ts-check
import { defineConfig } from 'astro/config';

// Ny vært: https://folketsmedie.pages.dev/ (Cloudflare Pages, rod '/').
// Gammel vært: https://mattomadsen.github.io/folketsmedie/ (gh-pages, stien '/folketsmedie').
// SITE_URL og SITE_BASE sættes af scripts/build-cloudflare.sh. Uden dem bygges til gh-pages som før.
export default defineConfig({
  site: process.env.SITE_URL || 'https://mattomadsen.github.io',
  base: process.env.SITE_BASE || '/folketsmedie',
  trailingSlash: 'always',
});
