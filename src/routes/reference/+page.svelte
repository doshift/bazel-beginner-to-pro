<script lang="ts">
  import { appHref } from '#lib/paths';

  const shelves = [
    { href: '/labs', name: 'Interactive labs', use: 'Change one input and watch the graph, cache or platform choice respond.' },
    { href: '/patterns', name: 'Patterns and anti-patterns', use: 'Compare two recipes side by side and identify the line that changes the design.' },
    { href: '/videos', name: 'Animations', use: 'Replay a build phase or cache lookup when the sequence is hard to picture.' },
    { href: '/hands-on', name: 'Runnable projects', use: 'Explore the IVI source and the separate Make/Bazel comparison project.' },
    { href: '/toolkit', name: 'Configuration and troubleshooting', use: 'Look up a flag or investigate a symptom in a build you already understand.' },
    { href: '/drills', name: 'Whiteboard drills', use: 'Rehearse a design decision after finishing the relevant module.' },
    { href: '/presentation', name: 'Presentation deck', use: 'Present the visual walkthrough, including the cloud cache and remote execution examples.' }
  ];
</script>

<svelte:head><title>Reference library · Bazel Mastery</title></svelte:head>

<article class="mx-auto max-w-3xl">
  <p class="text-sm font-semibold text-primary">Optional resources</p>
  <h1 class="my-2 text-3xl font-bold tracking-tight">Reference library</h1>
  <p class="max-w-prose text-muted-foreground">These are tools to revisit, not another checklist. If you're new to Bazel, <a href={appHref('/')} class="underline underline-offset-4">follow the course in order</a>. Each chapter links to the resources that help with its particular problem.</p>
  <ul class="mt-7 divide-y border-y">
    {#each shelves as shelf (shelf.href)}
      <li class="py-4">
        <a class="font-semibold text-primary underline-offset-4 hover:underline" href={appHref(shelf.href)}>{shelf.name} →</a>
        <p class="mt-1 text-sm text-muted-foreground">{shelf.use}</p>
      </li>
    {/each}
  </ul>
</article>
