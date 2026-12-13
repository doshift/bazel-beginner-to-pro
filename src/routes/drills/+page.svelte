<script lang="ts">
  import RecommendedBadge from '#lib/components/RecommendedBadge.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
  import { sortRecommended } from '#lib/navigation';
  import { appHref } from '#lib/paths';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { role } from '#lib/stores/role.svelte';

  // First client render must equal the prerender, so ordering waits for mount.
  const activeRole = $derived(mounted.value ? role.value : null);
  const drills = $derived(sortRecommended(WHITEBOARD_DRILLS, activeRole));
</script>

<svelte:head>
  <title>Drills — Bazel Mastery</title>
</svelte:head>

<div class="space-y-8">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">Architecture Defense Drills</h1>
    <p class="text-muted-foreground">Optional practice for <a class="underline underline-offset-4" href={appHref('/learn/d2-b4-whiteboard-drills')}>the fleet decision</a>. Sketch your answer first, then reveal a reference diagram and its matching Bazel syntax.</p>
  </header>

  <ul class="grid gap-3 sm:grid-cols-2">
    {#each drills as d (d.id)}
      <li>
        <Card.Root class="h-full">
          <Card.Header>
            <RecommendedBadge roles={d.roles} />
            <Card.Title><a href={appHref(`/drills/${d.id}`)} class="hover:underline">Drill {d.order} · {d.title}</a></Card.Title>
            <Card.Description>{d.prompt}</Card.Description>
            <div><Badge variant="secondary">{d.timeMinutes} min cold draw</Badge></div>
          </Card.Header>
        </Card.Root>
      </li>
    {/each}
  </ul>
</div>
