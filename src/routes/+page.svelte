<script lang="ts">
  import { browser } from '$app/env';
  import { onMount } from 'svelte';
  import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
  import RecommendedBadge from '#lib/components/RecommendedBadge.svelte';
  import RolePicker from '#lib/components/RolePicker.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import * as Collapsible from '#lib/components/ui/collapsible/index.js';
  import { Progress } from '#lib/components/ui/progress/index.js';
  import { LEVELS } from '#lib/data/levels';
  import { SKIP_LIST } from '#lib/data/sprint';
  import { ROLE_DISMISSED_KEY, continueTarget, showRolePrompt } from '#lib/learn';
  import { levelProgress, orderedTopics, topicsForLevel } from '#lib/navigation';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { progress } from '#lib/stores/progress.svelte';
  import { role } from '#lib/stores/role.svelte';

  let dismissed = $state(false);

  onMount(() => {
    if (!browser) return;
    try {
      dismissed = localStorage.getItem(ROLE_DISMISSED_KEY) === '1';
    } catch {
      // blocked storage; prompt stays visible until dismissed this session
    }
  });

  function dismiss(): void {
    dismissed = true;
    try {
      localStorage.setItem(ROLE_DISMISSED_KEY, '1');
    } catch {
      // storage unavailable; dismissal lasts for this session only
    }
  }

  // Progress-dependent values are empty until mount so hydration matches the prerender.
  const done = $derived(mounted.value ? progress.done : []);
  const target = $derived(continueTarget(done));
  const total = orderedTopics().length;
  const started = $derived(done.length > 0);
  const levels = LEVELS.map((l) => ({ ...l, topics: topicsForLevel(l.id) }));
</script>

<svelte:head>
  <title>Bazel Mastery — a beginner to pro learning path</title>
</svelte:head>

<div class="space-y-8">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">Bazel Mastery</h1>
    <p class="text-muted-foreground">
      A four-level path from the Bazel mental model to principal-level architecture, for architects,
      tech leads and developers.
    </p>
  </header>

  {#if showRolePrompt({ mounted: mounted.value, role: role.value, dismissed })}
    <Card.Root>
      <Card.Header>
        <Card.Title>
          <h2>What is your role?</h2>
        </Card.Title>
        <Card.Description>
          Pick one and we will flag the topics, labs and patterns most relevant to you. You can change
          it any time from the top bar.
        </Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-wrap items-center gap-3">
        <RolePicker />
        <Button variant="ghost" onclick={dismiss}>Not now</Button>
      </Card.Content>
    </Card.Root>
  {/if}

  <section aria-labelledby="track-heading" class="space-y-4">
    <h2 id="track-heading" class="text-xl font-semibold">Your path</h2>
    <ol class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {#each levels as level, i (level.id)}
        {@const prog = levelProgress(level.id, done)}
        <li class="space-y-2 rounded-lg border p-3">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-sm font-medium">{i + 1}. {level.name}</span>
            <span class="text-muted-foreground text-xs tabular-nums">{prog.done}/{prog.total}</span>
          </div>
          <Progress
            value={prog.done}
            max={prog.total}
            aria-label="{level.name} progress: {prog.done} of {prog.total} topics"
          />
        </li>
      {/each}
    </ol>

    {#if target}
      <Button href="/learn/{target.topic.id}" size="lg" class="h-auto max-w-full whitespace-normal py-2 text-left">
        {started ? 'Continue' : 'Start'}: {target.topic.title}
      </Button>
      <p class="text-muted-foreground text-sm">
        {target.level.name} level · {done.length} of {total} topics complete
      </p>
    {:else}
      <p role="status" class="rounded-md border border-green-600/50 p-3 font-medium">
        Path complete — all {total} topics finished.
      </p>
    {/if}
  </section>

  <section aria-labelledby="levels-heading" class="space-y-4">
    <h2 id="levels-heading" class="text-xl font-semibold">Levels</h2>
    <div class="grid gap-4 md:grid-cols-2">
      {#each levels as level (level.id)}
        <Card.Root>
          <Card.Header>
            <Card.Title>
              <h3>{level.name}</h3>
            </Card.Title>
            <Card.Description>{level.summary}</Card.Description>
          </Card.Header>
          <Card.Content>
            <ul class="space-y-3">
              {#each level.topics as topic (topic.id)}
                <li class="space-y-1">
                  <div class="flex items-start gap-2">
                    <span class="w-4 shrink-0 text-sm" aria-hidden="true">
                      {mounted.value && progress.isDone(topic.id) ? '✓' : ''}
                    </span>
                    <a href="/learn/{topic.id}" class="text-sm font-medium hover:underline">
                      {topic.title}
                      {#if mounted.value && progress.isDone(topic.id)}
                        <span class="sr-only">(completed)</span>
                      {/if}
                    </a>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 pl-6">
                    <Badge variant="outline">{topic.durationLabel}</Badge>
                    <RecommendedBadge roles={topic.roles} />
                  </div>
                </li>
              {/each}
            </ul>
          </Card.Content>
        </Card.Root>
      {/each}
    </div>
  </section>

  <Collapsible.Root>
    <Collapsible.Trigger
      class="flex items-center gap-2 text-lg font-semibold [&[data-state=open]>svg]:rotate-180"
    >
      What you can skip
      <ChevronDownIcon class="size-4 transition-transform" aria-hidden="true" />
    </Collapsible.Trigger>
    <Collapsible.Content>
      <ul class="mt-3 space-y-3">
        {#each SKIP_LIST as item (item.topic)}
          <li class="rounded-md border p-3">
            <p class="font-medium">{item.topic}</p>
            <p class="text-muted-foreground text-sm">{item.reason}</p>
          </li>
        {/each}
      </ul>
    </Collapsible.Content>
  </Collapsible.Root>
</div>
