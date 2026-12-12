<script lang="ts">
  import RecommendedBadge from '#lib/components/RecommendedBadge.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
  import { sortRecommended } from '#lib/navigation';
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
    <h1 class="text-3xl font-bold tracking-tight">Drills</h1>
    <p class="text-muted-foreground">Day 2 · {WHITEBOARD_DRILLS.length} timed whiteboard drills. Draw cold, self-grade, then reveal the blueprint.</p>
  </header>

  <ul class="grid gap-3 sm:grid-cols-2">
    {#each drills as d (d.id)}
      <li>
        <Card.Root class="h-full">
          <Card.Header>
            <RecommendedBadge roles={d.roles} />
            <Card.Title><a href="/drills/{d.id}" class="hover:underline">Drill {d.order} · {d.title}</a></Card.Title>
            <Card.Description>{d.prompt}</Card.Description>
            <div><Badge variant="secondary">{d.timeMinutes} min cold draw</Badge></div>
          </Card.Header>
        </Card.Root>
      </li>
    {/each}
  </ul>
</div>
