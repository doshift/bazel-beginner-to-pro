<script lang="ts">
  import LabRenderer from '#lib/components/LabRenderer.svelte';
  import { topicsUsingLab } from '#lib/navigation';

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
        Part of:
        {#each topics as t, i (t.id)}{i > 0 ? ', ' : ' '}<a href="/learn/{t.id}" class="underline underline-offset-4">{t.title}</a>{/each}
      </p>
    {/if}
  </header>

  {#key lab.id}
    <LabRenderer labId={lab.id} />
  {/key}
</article>
