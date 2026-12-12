import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3 takes its configuration here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      prerender: {
        // TEMPORARY (remove in Task 12): the sidebar links to section pages built in later
        // tasks. Only 404s under these not-yet-built prefixes are tolerated; any other
        // broken link (including under /learn) still fails the build.
        handleHttpError: ({ status, path, message }) => {
          const pending = ['/labs', '/videos', '/patterns', '/drills', '/toolkit', '/hands-on'];
          if (status === 404 && pending.some((p) => path === p || path.startsWith(p + '/'))) return;
          throw new Error(message || `${status} ${path}`);
        },
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
