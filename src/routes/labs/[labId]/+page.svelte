<script lang="ts">
  import LabRenderer from '#lib/components/LabRenderer.svelte';
  import WorkedLesson from '#lib/components/lesson/WorkedLesson.svelte';
  import { topicsUsingLab } from '#lib/navigation';
  import { appHref } from '#lib/paths';

  let { data } = $props();

  const lab = $derived(data.lab);
  const topics = $derived(topicsUsingLab(lab.id));
</script>

<svelte:head>
  <title>{lab.title} — Bazel Mastery</title>
</svelte:head>

<article class="space-y-6">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">{lab.title}</h1>
    <p class="text-muted-foreground">{lab.subtitle}</p>
    {#if topics.length > 0}
      <p class="text-sm">
        Practice for:
        {#each topics as t, i (t.id)}{i > 0 ? ' · ' : ' '}<a href={appHref(`/learn/${t.id}`)} class="underline underline-offset-4">Chapter {t.blockNumber}: {t.title}</a>{/each}
      </p>
    {/if}
  </header>

  {#key lab.id}
    <LabRenderer labId={lab.id} showLesson={false} />
    <details class="rounded-lg border p-4">
      <summary class="cursor-pointer font-semibold">Revisit the diagram and practice the syntax</summary>
      <div class="mt-4"><WorkedLesson lessonId={lab.id} /></div>
    </details>
  {/key}
</article>
