<script lang="ts">
  import PatternCard from '#lib/components/PatternCard.svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import { PATTERNS } from '#lib/data/patterns';
  import { sortRecommended } from '#lib/navigation';
  import { PATTERN_CATEGORIES, filterPatterns, type PatternFilter } from '#lib/patterns';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { role } from '#lib/stores/role.svelte';

  let category = $state<PatternFilter['category']>('all');
  let query = $state('');

  // First client render must equal the prerender, so ordering waits for mount.
  const activeRole = $derived(mounted.value ? role.value : null);
  const shown = $derived(sortRecommended(filterPatterns(PATTERNS, { category, query }), activeRole));
</script>

<svelte:head>
  <title>Patterns — Bazel Mastery</title>
</svelte:head>

<div class="space-y-6">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">Anti-patterns ({PATTERNS.length})</h1>
    <p class="text-muted-foreground">See what goes wrong as the IVI stack grows across HMI UIs and daemons. Compare each drawing with the code below it, then write the line that fixes the problem.</p>
  </header>

  <div class="space-y-3">
    <label class="block space-y-1 text-sm font-medium">
      <span>Search patterns</span>
      <Input type="search" placeholder="Search patterns..." bind:value={query} />
    </label>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
      {#each PATTERN_CATEGORIES as c (c.id)}
        <Button
          type="button"
          size="sm"
          variant={category === c.id ? 'default' : 'outline'}
          aria-pressed={category === c.id}
          onclick={() => (category = c.id)}
        >
          {c.label}
        </Button>
      {/each}
    </div>
  </div>

  <p class="text-muted-foreground text-sm" aria-live="polite">{shown.length} of {PATTERNS.length} patterns</p>

  {#if shown.length > 0}
    <ul class="grid gap-3 sm:grid-cols-2">
      {#each shown as pattern (pattern.id)}
        <li><PatternCard {pattern} /></li>
      {/each}
    </ul>
  {:else}
    <p class="text-muted-foreground">No patterns match your search.</p>
  {/if}
</div>
