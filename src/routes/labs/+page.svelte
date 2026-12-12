<script lang="ts">
  import RecommendedBadge from '#lib/components/RecommendedBadge.svelte';
  import * as Card from '#lib/components/ui/card/index.js';
  import { LEVELS } from '#lib/data/levels';
  import { labGroups, sortRecommended } from '#lib/navigation';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { role } from '#lib/stores/role.svelte';

  const groups = labGroups();
  // First client render must equal the prerender, so ordering waits for mount.
  const activeRole = $derived(mounted.value ? role.value : null);
  const sections = $derived(
    groups.map((g) => ({
      key: g.level ?? 'more',
      name: g.level === null ? 'More labs' : (LEVELS.find((l) => l.id === g.level)?.name ?? ''),
      labs: sortRecommended(g.labs, activeRole),
    })),
  );
</script>

<svelte:head>
  <title>Labs — Bazel Mastery</title>
</svelte:head>

<div class="space-y-8">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">Labs</h1>
    <p class="text-muted-foreground">Interactive simulations, grouped by the level where you first meet them.</p>
  </header>

  {#each sections as section (section.key)}
    <section class="space-y-3" aria-labelledby="labs-{section.key}">
      <h2 id="labs-{section.key}" class="text-xl font-semibold">{section.name}</h2>
      <ul class="grid gap-3 sm:grid-cols-2">
        {#each section.labs as lab (lab.id)}
          <li>
            <Card.Root class="h-full">
              <Card.Header>
                <RecommendedBadge roles={lab.roles} />
                <Card.Title><a href="/labs/{lab.id}" class="hover:underline">{lab.title}</a></Card.Title>
                <Card.Description>{lab.subtitle}</Card.Description>
              </Card.Header>
            </Card.Root>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
