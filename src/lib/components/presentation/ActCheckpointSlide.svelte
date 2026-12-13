<script lang="ts">
  import { toast } from 'svelte-sonner';
  import GateQuiz from '#lib/components/GateQuiz.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { appHref } from '#lib/paths';
  import { progress } from '#lib/stores/progress.svelte';
  import type { Topic } from '#lib/types/bazel';

  interface Props {
    topics: Topic[];
  }

  let { topics }: Props = $props();

  let selectedId = $state('');

  const active = $derived(topics.find((t) => t.id === selectedId) ?? topics[0]);

  function onCorrect(): void {
    if (!active) return;
    if (!progress.isDone(active.id)) {
      progress.markDone(active.id);
      toast.success(`Checked off: ${active.title}`);
    }
  }

</script>

{#if active}
  <div class="space-y-4">
    <div class="flex flex-wrap gap-2">
      {#each topics as t (t.id)}
        {@const done = mounted.value && progress.isDone(t.id)}
        <Button
          type="button"
          size="sm"
          variant={t.id === active.id ? 'default' : 'outline'}
          aria-pressed={t.id === active.id}
          class="h-auto max-w-full whitespace-normal py-2 text-left"
          onclick={() => (selectedId = t.id)}
        >
          <span>{done ? '✓ ' : ''}Ch {t.blockNumber} · {t.title}</span>
        </Button>
      {/each}
    </div>

    <div class="grid gap-4 lg:grid-cols-5">
      <div class="space-y-3 rounded-xl border border-border/60 bg-card/50 p-5 lg:col-span-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-xs font-semibold text-primary">CHAPTER {active.blockNumber} RECAP</span>
          <Badge variant="outline">{active.durationLabel}</Badge>
        </div>
        <h3 class="text-base font-semibold">{active.title}</h3>
        <a class="text-sm underline underline-offset-4" href={appHref(`/learn/${active.id}#syntax-lesson`)}>Revisit the diagram and syntax</a>
        <ul class="list-disc space-y-2 pl-4 text-sm text-muted-foreground">
          {#each active.concepts as [heading, explanation] (heading)}
            <li><strong>{heading}.</strong> <GlossaryText text={explanation} /></li>
          {/each}
        </ul>
      </div>

      <div class="rounded-xl border border-border/60 bg-card/50 p-5 lg:col-span-3">
        {#key active.id}
          <GateQuiz question={active.gateQuestion} {onCorrect} />
        {/key}
      </div>
    </div>
  </div>
{/if}
