import { defineConfig } from 'cypress';

/**
 * End-to-end tests at phone size, against the built web app that `npm run e2e:web` serves
 * (Story_012, ADR008 §6).
 *
 * This is an `.mjs` file because Cypress 13 can't load a `.js` or `.ts` config with TypeScript 6.
 */
export default defineConfig({
  viewportWidth: 384,
  viewportHeight: 832,
  // The tests use the real Supabase project, which can be slower than the 4 s default
  defaultCommandTimeout: 10000,
  e2e: {
    baseUrl: 'http://localhost:4173/movie-night',
  },
});
