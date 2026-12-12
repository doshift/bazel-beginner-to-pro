<script lang="ts">
  import { toast } from 'svelte-sonner';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GateQuiz from '#lib/components/GateQuiz.svelte';
  import LabRenderer from '#lib/components/LabRenderer.svelte';
  import PatternCard from '#lib/components/PatternCard.svelte';
  import VideoPlayer from '#lib/components/VideoPlayer.svelte';
  import RecommendedBadge from '#lib/components/RecommendedBadge.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import * as Tabs from '#lib/components/ui/tabs/index.js';
  import { LEVELS } from '#lib/data/levels';
  import { getDrill, getLab, getPattern } from '#lib/data/lookup';
  import { videoMeta } from '#lib/data/videos';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
  import { completionMessage } from '#lib/learn';
  import { prevNext } from '#lib/navigation';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { progress } from '#lib/stores/progress.svelte';

  let { data } = $props();

  const topic = $derived(data.topic);
  const level = $derived(LEVELS.find((l) => l.id === topic.level));
  const nav = $derived(prevNext(topic.id));
  const complete = $derived(mounted.value && progress.isDone(topic.id));
  const video = $derived(topic.videoId ? videoMeta(topic.videoId) : undefined);
  const labs = $derived(topic.labLinks.flatMap((l) => (getLab(l.labId) ? [{ ...l, lab: getLab(l.labId)! }] : [])));
  const patterns = $derived(topic.patternIds.flatMap((id) => getPattern(id) ?? []));
  const isDrills = $derived(topic.id === 'd2-b4-whiteboard-drills');
  const drills = $derived(WHITEBOARD_DRILLS.flatMap((d) => getDrill(d.id) ?? []));

  function onCorrect(): void {
    // Re-answering a completed topic must not re-toast or toggle it off.
    if (progress.isDone(topic.id)) return;
    progress.markDone(topic.id);
    toast.success(completionMessage(nav.next));
  }
</script>

<svelte:head>
  <title>{topic.title} — Bazel Mastery</title>
</svelte:head>

<article class="space-y-10">
  <header class="space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      {#if level}<Badge>{level.name}</Badge>{/if}
      <Badge variant="outline">{topic.durationLabel}</Badge>
      <RecommendedBadge roles={topic.roles} />
    </div>
    <h1 class="text-3xl font-bold tracking-tight">{topic.title}</h1>
    <p class="text-muted-foreground">{topic.visualGoal}</p>
    <Button
      variant={complete ? 'secondary' : 'default'}
      aria-pressed={complete}
      onclick={() => progress.toggle(topic.id)}
    >
      {complete ? '✓ Completed — mark incomplete' : 'Mark complete'}
    </Button>
  </header>

  <section class="space-y-3" aria-labelledby="key-ideas">
    <h2 id="key-ideas" class="text-xl font-semibold">Key ideas</h2>
    <ul class="list-disc space-y-2 pl-5">
      {#each topic.keyTakeaways as idea (idea)}
        <li>{idea}</li>
      {/each}
    </ul>
  </section>

  {#if video}
    <section class="space-y-3" aria-labelledby="watch">
      <h2 id="watch" class="text-xl font-semibold">Watch</h2>
      <div class="flex items-center justify-between gap-2">
        <p class="text-sm font-medium">{video.title}</p>
        <Button variant="outline" size="sm" href="/videos/{video.id}">Open full page</Button>
      </div>
      {#key video.id}
        <VideoPlayer videoId={video.id} />
      {/key}
    </section>
  {/if}

  {#if isDrills}
    <section class="space-y-3" aria-labelledby="drills">
      <h2 id="drills" class="text-xl font-semibold">Whiteboard drills</h2>
      <ul class="grid gap-3 sm:grid-cols-2">
        {#each drills as drill (drill.id)}
          <li>
            <Card.Root>
              <Card.Header>
                <Card.Title>
                  <a href="/drills/{drill.id}" class="hover:underline">{drill.title}</a>
                </Card.Title>
                <Card.Description>{drill.timeMinutes} min timed drill</Card.Description>
              </Card.Header>
            </Card.Root>
          </li>
        {/each}
      </ul>
    </section>
  {:else if labs.length > 0}
    <section class="space-y-3" aria-labelledby="labs">
      <h2 id="labs" class="text-xl font-semibold">Interactive {labs.length > 1 ? 'labs' : 'lab'}</h2>
      {#if labs.length > 1}
        {#key topic.id}
          <Tabs.Root value={labs[0].labId}>
            <Tabs.List class="max-w-full justify-start overflow-x-auto">
              {#each labs as l (l.labId)}
                <Tabs.Trigger value={l.labId}>{l.lab.title}</Tabs.Trigger>
              {/each}
            </Tabs.List>
            {#each labs as l (l.labId)}
              <Tabs.Content value={l.labId} class="space-y-3 pt-3">
                <div class="flex justify-end">
                  <Button variant="outline" size="sm" href="/labs/{l.labId}">Open full screen</Button>
                </div>
                <LabRenderer labId={l.labId} />
              </Tabs.Content>
            {/each}
          </Tabs.Root>
        {/key}
      {:else}
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <p class="text-sm font-medium">{labs[0].lab.title}</p>
            <Button variant="outline" size="sm" href="/labs/{labs[0].labId}">Open full screen</Button>
          </div>
          <LabRenderer labId={labs[0].labId} />
        </div>
      {/if}
    </section>
  {/if}

  {#if patterns.length > 0}
    <section class="space-y-3" aria-labelledby="anti-patterns">
      <h2 id="anti-patterns" class="text-xl font-semibold">Anti-patterns</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        {#each patterns as pattern (pattern.id)}
          <PatternCard {pattern} />
        {/each}
      </div>
    </section>
  {/if}

  {#if topic.handsOnCmds && topic.handsOnCmds.length > 0}
    <section class="space-y-3" aria-labelledby="try-it">
      <h2 id="try-it" class="text-xl font-semibold">Try it</h2>
      {#each topic.handsOnCmds as c (c.cmd)}
        <div class="space-y-1">
          <p class="text-muted-foreground text-sm">{c.note}</p>
          <CodeBlock filename="shell" code={c.cmd} />
        </div>
      {/each}
    </section>
  {/if}

  <section class="space-y-3" aria-labelledby="check">
    <h2 id="check" class="text-xl font-semibold">Check your understanding</h2>
    {#key topic.id}
      <GateQuiz question={topic.gateQuestion} {onCorrect} />
    {/key}
  </section>

  <nav aria-label="Topic navigation" class="flex flex-wrap justify-between gap-2 border-t pt-6">
    {#if nav.prev}
      <Button variant="outline" class="h-auto max-w-full whitespace-normal py-2 text-left" href="/learn/{nav.prev.id}">← {nav.prev.title}</Button>
    {:else}
      <span></span>
    {/if}
    {#if nav.next}
      <Button class="h-auto max-w-full whitespace-normal py-2 text-left" href="/learn/{nav.next.id}">{nav.next.title} →</Button>
    {/if}
  </nav>
</article>
