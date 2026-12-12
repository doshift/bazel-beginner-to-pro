<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import PatternVisualDiff from '#lib/components/PatternVisualDiff.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Tabs from '#lib/components/ui/tabs/index.js';
  import { topicsUsingPattern } from '#lib/navigation';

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
  </header>

  <PatternVisualDiff kind={pattern.diagramKind} />

  {#key pattern.id}
    <Tabs.Root value="anti">
      <Tabs.List>
        <Tabs.Trigger value="anti">Anti-pattern</Tabs.Trigger>
        <Tabs.Trigger value="good">Good pattern</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="anti" class="space-y-3 pt-3">
        <h2 class="text-lg font-semibold">{pattern.antiPattern.title}</h2>
        <CodeBlock filename={pattern.antiPattern.filename} code={pattern.antiPattern.code} variant="bad" />
        <ul class="list-disc space-y-1 pl-5">
          {#each pattern.antiPattern.redFlags as flag (flag)}<li>{flag}</li>{/each}
        </ul>
      </Tabs.Content>
      <Tabs.Content value="good" class="space-y-3 pt-3">
        <h2 class="text-lg font-semibold">{pattern.goodPattern.title}</h2>
        <CodeBlock filename={pattern.goodPattern.filename} code={pattern.goodPattern.code} variant="good" />
        <ul class="list-disc space-y-1 pl-5">
          {#each pattern.goodPattern.wins as win (win)}<li>{win}</li>{/each}
        </ul>
      </Tabs.Content>
    </Tabs.Root>
  {/key}

  <section class="space-y-2" aria-labelledby="audit">
    <h2 id="audit" class="text-xl font-semibold">Audit command</h2>
    <CodeBlock filename="shell" code={pattern.auditCmd} />
  </section>

  {#if topics.length > 0}
    <p class="text-sm">
      Used in:
      {#each topics as t, i (t.id)}{i > 0 ? ', ' : ' '}<a href="/learn/{t.id}" class="underline underline-offset-4">{t.title}</a>{/each}
    </p>
  {/if}
</article>
