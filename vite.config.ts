import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

const runtimeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const rawBase = runtimeEnv?.BASE_PATH ?? '';
const base = (rawBase && rawBase !== '/' ? `/${rawBase.replace(/^\/+|\/+$/g, '')}` : '') as '' | `/${string}`;

// SvelteKit 3 takes its configuration here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter({
        fallback: '404.html',
      }),
      paths: {
        base,
        relative: false,
      },
    }),
  ],
  build: {
    // Only the lazily loaded elkjs chunk (~1.46 MB, loaded when a diagram mounts) exceeds the
    // default 500 kB; raise the limit just above it so the build output stays clean.
    chunkSizeWarningLimit: 1600,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
