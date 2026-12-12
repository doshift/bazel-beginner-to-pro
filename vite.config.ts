import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3 takes its configuration here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [tailwindcss(), sveltekit({ adapter: adapter(), alias: { $lib: 'src/lib' } })],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
