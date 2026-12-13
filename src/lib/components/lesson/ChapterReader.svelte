<script lang="ts">
  import WorkedLesson from '#lib/components/lesson/WorkedLesson.svelte';
  import ChapterPreview from './ChapterPreview.svelte';
  import { LEVELS } from '#lib/data/levels';
  import { getPattern } from '#lib/data/lookup';
  import { videoMeta } from '#lib/data/videos';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
  import { WORKED_LESSONS } from '#lib/data/workedLessons';
  import { prevNext } from '#lib/navigation';
  import { appHref } from '#lib/paths';
  import type { Topic } from '#lib/types/bazel';

  let { topic }: { topic: Topic } = $props();
  const level = $derived(LEVELS.find((l) => l.id === topic.level));
  const nav = $derived(prevNext(topic.id));
  const patterns = $derived(topic.patternIds.flatMap((id) => getPattern(id) ?? []));
  const video = $derived(topic.videoId ? videoMeta(topic.videoId) : undefined);

</script>

<svelte:head>
  <title>Chapter {topic.blockNumber}: {topic.title} · Bazel Mastery</title>
  <meta name="description" content={topic.visualGoal} />
</svelte:head>

{#key topic.id}
  <article class="mx-auto flex max-w-4xl flex-col gap-5">
    <header class="flex flex-col items-start gap-2">
      <p class="text-sm text-muted-foreground"><a href={appHref(`/chapters#module-${topic.level}`)} class="text-primary underline-offset-4 hover:underline">Module {topic.level} · {level?.name}</a> / Chapter {topic.blockNumber}</p>
      <h1 class="max-w-3xl text-3xl font-bold tracking-tight md:text-4xl">{topic.title}</h1>
    </header>

    <div id="syntax-lesson">
      <ChapterPreview lesson={WORKED_LESSONS[topic.lessonId]} picture={topic.picture} />
    </div>

    <div class="divide-y border-y">
    <details id="mechanism" class="py-3">
      <summary class="cursor-pointer font-semibold">Why it works</summary>
      <p class="mt-3 max-w-prose">{topic.story}</p>
      <dl class="mt-4 flex flex-col gap-4">
        {#each topic.concepts as [heading, explanation] (heading)}
          <div>
            <dt class="font-semibold">{heading}</dt>
            <dd class="mt-1 max-w-prose leading-relaxed">{explanation}</dd>
          </div>
        {/each}
      </dl>
      <div id="check" class="mt-4 max-w-prose">
        <h2 id="checkpoint" class="font-semibold">{topic.gateQuestion.prompt}</h2>
        <p>{topic.gateQuestion.options[topic.gateQuestion.correctIndex]}. {topic.gateQuestion.explanation}</p>
      </div>
      <p class="mt-4 max-w-prose text-muted-foreground">{topic.handoff}</p>
    </details>

    <details class="py-3">
      <summary class="cursor-pointer font-semibold">Full diagram, code &amp; commands</summary>
      <div class="mt-4"><WorkedLesson lessonId={topic.lessonId} prediction={topic.prediction} readOnly /></div>
    </details>

    <details id="resources" class="py-3">
      <summary class="cursor-pointer font-semibold">Labs &amp; references</summary>
      <ul class="mt-3 flex flex-col gap-2 text-sm">
        {#each topic.labLinks as lab (lab.labId)}
          <li>Lab · <a class="underline underline-offset-4" href={appHref(`/labs/${lab.labId}`)}>{lab.label}</a></li>
        {/each}
        {#if video}
          <li>Animation · <a class="underline underline-offset-4" href={appHref(`/videos/${video.id}`)}>{video.title}</a></li>
        {/if}
        {#each patterns as pattern (pattern.id)}
          <li>Compare code and diagrams · <a class="underline underline-offset-4" href={appHref(`/patterns/${pattern.id}`)}>{pattern.title}</a></li>
        {/each}
        {#if topic.lessonId === 'command-execution-flow'}
          <li>Source tour · <a class="underline underline-offset-4" href={appHref('/hands-on')}>Browse the supplied dashboard project</a></li>
        {:else if topic.lessonId === 'gateway-ecu-walkthrough'}
          <li>Presentation · <a class="underline underline-offset-4" href={appHref('/presentation#component-blueprint')}>Map the embedded system’s parts</a></li>
        {:else if topic.lessonId === 'cache-bwob'}
          <li>Presentation · <a class="underline underline-offset-4" href={appHref('/presentation#cloud-cache')}>Design a cloud cache</a> or <a class="underline underline-offset-4" href={appHref('/presentation#remote-execution')}>add remote execution workers</a></li>
        {:else if topic.lessonId === 'fleet-decision'}
          {#each WHITEBOARD_DRILLS as drill (drill.id)}
            <li>Whiteboard · <a class="underline underline-offset-4" href={appHref(`/drills/${drill.id}`)}>{drill.title}</a></li>
          {/each}
        {/if}
      </ul>
    </details>
    </div>
    <nav aria-label="Chapter navigation" class="flex w-full flex-wrap items-center justify-between gap-3">
      {#if nav.prev}
        <a class="text-sm underline underline-offset-4" href={appHref(`/learn/${nav.prev.id}`)}>← Previous chapter</a>
      {/if}
      {#if nav.next}
        <a href={appHref(`/learn/${nav.next.id}`)} rel="next" class="font-semibold text-primary underline underline-offset-4">Next: {nav.next.title} →</a>
      {:else}
        <a href={appHref('/chapters')} class="underline underline-offset-4">Return to contents →</a>
      {/if}
    </nav>
  </article>
{/key}
