<script lang="ts">
  import DrillRunner from '#lib/components/DrillRunner.svelte';
  import { appHref } from '#lib/paths';

  let { data } = $props();
  const drill = $derived(data.drill);
</script>

<svelte:head>
  <title>{drill.title} — Bazel Mastery</title>
</svelte:head>

<!-- Keyed so navigating between drills mounts a fresh runner (timer, reveal and
     interval all start clean); DrillRunner also resets itself on drill.id change. -->
<p class="mb-3 text-sm"><a class="underline underline-offset-4" href={appHref('/learn/d2-b4-whiteboard-drills#syntax-lesson')}>Back to the fleet decision</a></p>
{#key drill.id}
  <DrillRunner {drill} />
{/key}
