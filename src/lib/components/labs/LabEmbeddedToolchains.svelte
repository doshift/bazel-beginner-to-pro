<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import { EMBEDDED_BAD_SPEC, EMBEDDED_GOOD_SPEC } from '#lib/diagrams/embedded';
  let mode = $state<'good' | 'bad'>('good');
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5">
      <Button type="button" onclick={() => (mode = 'good')} size="sm" variant="outline" class={mode === 'good' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : ''}>
        ✓ Good Pattern: Platforms + cfg="exec" + Scoped License Pool
      </Button>
      <Button type="button" onclick={() => (mode = 'bad')} size="sm" variant="outline" class={mode === 'bad' ? 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300 dark:border-red-500/50 dark:bg-red-500/15 dark:hover:bg-red-500/25' : ''}>
        ✕ Anti-Pattern: --spawn_strategy=local + Flag Soup
      </Button>
    </div>
  </div>

  {#if mode === 'good'}
    <FlowDiagram spec={EMBEDDED_GOOD_SPEC} />
  {:else}
    <FlowDiagram spec={EMBEDDED_BAD_SPEC} />
  {/if}
</div>
