<script lang="ts">
  import { page } from '$app/state';
  import BazelrcBuilder from '#lib/components/BazelrcBuilder.svelte';
  import TriageCards from '#lib/components/TriageCards.svelte';
  import * as Tabs from '#lib/components/ui/tabs/index.js';
  import { appHref } from '#lib/paths';

  let tab = $state('bazelrc');

  // Task 11 search links triage items to /toolkit#triage. Effects run only in the
  // browser (after mount), so prerender and hydration both start on the default tab;
  // it also reacts to hash changes while already on this page.
  $effect(() => {
    if (page.url.hash === '#triage') tab = 'triage';
  });
</script>

<svelte:head>
  <title>Toolkit — Bazel Mastery</title>
</svelte:head>

<div class="space-y-6">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">.bazelrc Builder & Rapid Triage Playbooks</h1>
    <p class="text-muted-foreground">Use these tools after <a href={appHref('/learn/d1-b3-caching-bwob')} class="underline underline-offset-4">the caching chapter</a> to draft a configuration or investigate a build. They don’t configure a real cloud service.</p>
  </header>

  <Tabs.Root bind:value={tab}>
    <Tabs.List>
      <Tabs.Trigger value="bazelrc">.bazelrc builder</Tabs.Trigger>
      <Tabs.Trigger value="triage">Triage playbooks</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="bazelrc" class="pt-4"><BazelrcBuilder /></Tabs.Content>
    <Tabs.Content value="triage" class="pt-4"><TriageCards /></Tabs.Content>
  </Tabs.Root>
</div>
