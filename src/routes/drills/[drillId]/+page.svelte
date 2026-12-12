<script lang="ts">
  import DrillRunner from '#lib/components/DrillRunner.svelte';

  let { data } = $props();
  const drill = $derived(data.drill);
</script>

<svelte:head>
  <title>{drill.title} — Bazel Mastery</title>
</svelte:head>

<!-- Keyed so navigating between drills mounts a fresh runner (timer, reveal and
     interval all start clean); DrillRunner also resets itself on drill.id change. -->
{#key drill.id}
  <DrillRunner {drill} />
{/key}
