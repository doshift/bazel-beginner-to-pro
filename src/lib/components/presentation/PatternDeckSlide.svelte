<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import PatternLesson from '#lib/components/lesson/PatternLesson.svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import type { PatternEntry } from '#lib/types/bazel';

  interface Props {
    patterns: PatternEntry[];
  }

  let { patterns }: Props = $props();

  let selectedId = $state('');

  const active = $derived(patterns.find((p) => p.id === selectedId) ?? patterns[0]);
</script>

{#if active}
  <div class="space-y-4">
    <div class="flex flex-wrap gap-2">
      {#each patterns as p (p.id)}
        {@const isCurrent = p.id === active.id}
        <Button
          type="button"
          size="sm"
          variant={isCurrent ? 'default' : 'outline'}
          aria-pressed={isCurrent}
          class="h-auto max-w-full gap-2 whitespace-normal py-2 text-left"
          onclick={() => (selectedId = p.id)}
        >
          <span
            aria-hidden="true"
            class="size-2 rounded-full {p.severity === 'critical' ? 'bg-red-400' : p.severity === 'high' ? 'bg-amber-400' : 'bg-sky-400'}"
          ></span>
          {p.title}
        </Button>
      {/each}
    </div>

    <div class="rounded-lg border border-border/60 bg-card/50 px-4 py-2.5 text-sm">
      <strong class="text-primary">Rule of thumb:</strong> <GlossaryText text={active.oneLiner} />
    </div>

    <PatternLesson pattern={active} />

    <CodeBlock filename="audit.sh" code={active.auditCmd} />
  </div>
{/if}
