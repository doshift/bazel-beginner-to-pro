<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { ModeWatcher } from 'mode-watcher';
  import { page } from '$app/state';
  import GlossaryTooltipHost from '#lib/components/GlossaryTooltipHost.svelte';
  import { Toaster } from '#lib/components/ui/sonner/index.js';
  import { appHref } from '#lib/paths';
  import { mounted } from '#lib/stores/mounted.svelte';

  let { children } = $props();

  onMount(() => {
    mounted.value = true;
  });

  const isDeck = $derived(page.route.id === '/presentation');
  const inReader = $derived(page.route.id === '/' || page.route.id === '/learn/[topicId]' || page.route.id === '/chapters');
</script>

{#if !inReader}
  <ModeWatcher defaultMode="dark" />
  <Toaster />
  <GlossaryTooltipHost />
{/if}

{#if isDeck}
  {@render children()}
{:else}
  <a class="sr-only focus:not-sr-only" href="#course-main">Skip to content</a>
  <header class="border-b bg-card">
    <nav aria-label="Course navigation" class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
      <a href={appHref('/')} class="font-semibold tracking-tight">Bazel Mastery</a>
      <div class="flex gap-4 text-sm">
        <a href={appHref('/chapters')} aria-current={page.route.id === '/chapters' ? 'page' : undefined} class="hover:underline">Contents</a>
        <a href={appHref('/reference')} aria-current={page.route.id === '/reference' ? 'page' : undefined} class={!inReader ? 'font-semibold text-primary' : 'hover:underline'}>Reference library</a>
      </div>
    </nav>
  </header>
  <main id="course-main" class="min-h-dvh w-full px-5 py-7 md:px-10">
    <div class="mx-auto max-w-6xl min-w-0">
      {@render children()}
    </div>
  </main>
{/if}
