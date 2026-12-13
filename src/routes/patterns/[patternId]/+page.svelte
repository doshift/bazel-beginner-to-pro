<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import PatternLesson from '#lib/components/lesson/PatternLesson.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { topicsUsingPattern } from '#lib/navigation';
  import { appHref } from '#lib/paths';

  let { data } = $props();

  const pattern = $derived(data.pattern);
  const topics = $derived(topicsUsingPattern(pattern.id));
</script>

<svelte:head>
  <title>{pattern.title} — Bazel Mastery</title>
</svelte:head>

<article class="space-y-6">
  <header class="space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <Badge variant={pattern.severity === 'critical' ? 'destructive' : 'default'}>{pattern.severity}</Badge>
      <Badge variant="outline">{pattern.category}</Badge>
    </div>
    <h1 class="text-3xl font-bold tracking-tight">{pattern.title}</h1>
    <p class="text-muted-foreground">{pattern.oneLiner}</p>
    {#if topics.length > 0}
      <p class="text-sm">Related chapters:
        {#each topics as t, i (t.id)}{i > 0 ? ' · ' : ' '}<a href={appHref(`/learn/${t.id}`)} class="underline underline-offset-4">{t.blockNumber}. {t.title}</a>{/each}
      </p>
    {/if}
  </header>

  <PatternLesson {pattern} />

  <section class="space-y-2" aria-labelledby="audit">
    <h2 id="audit" class="text-xl font-semibold">Check the change</h2>
    <CodeBlock filename="shell" code={pattern.auditCmd} />
  </section>

</article>
