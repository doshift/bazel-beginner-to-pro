<script lang="ts">
  import { LEVELS } from '#lib/data/levels';
  import { topicsForLevel } from '#lib/navigation';
  import { appHref } from '#lib/paths';

  const modules = LEVELS.map((level) => ({ ...level, chapters: topicsForLevel(level.id) }));
</script>

<svelte:head>
  <title>Contents · Bazel Mastery</title>
</svelte:head>

<div class="mx-auto flex max-w-5xl flex-col gap-10">
  <section id="modules" aria-labelledby="outline">
    <h1 id="outline" class="text-3xl font-bold tracking-tight">Contents</h1>
    <ol class="mt-4 divide-y">
      {#each modules as module (module.id)}
        <li id="module-{module.id}" class="grid gap-4 py-6 md:grid-cols-[2fr_3fr] md:gap-8">
          <div>
            <p class="text-sm font-semibold text-primary">Module {module.id} · {module.name}</p>
            <h2 class="mt-1 text-xl font-semibold">{module.storyBeat}</h2>
            <p class="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{module.summary}</p>
          </div>
          <ol class="flex flex-col gap-1" aria-label="Module {module.id} chapters">
            {#each module.chapters as chapter (chapter.id)}
              <li>
                <a class="flex items-baseline gap-3 rounded px-2 py-2 hover:bg-muted focus-visible:outline-primary" href={appHref(`/learn/${chapter.id}`)}>
                  <span class="font-mono text-sm text-muted-foreground">{String(chapter.blockNumber).padStart(2, '0')}</span>
                  <span class="font-medium">{chapter.title}</span>
                </a>
              </li>
            {/each}
          </ol>
        </li>
      {/each}
    </ol>
  </section>
</div>
