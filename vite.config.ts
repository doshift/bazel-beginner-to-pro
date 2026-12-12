import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3 takes its configuration here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [tailwindcss(), sveltekit({
      adapter: adapter(),
      prerender: {
        // TEMPORARY (Tasks 4-9): sidebar links to section pages built in later tasks.
        // Remove once all routes exist so broken links fail the build again.
        handleHttpError: ({ status, path, message }) => {
          if (status === 404) return;
          throw new Error(message || `${status} ${path}`);
        },
      },
    })],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
