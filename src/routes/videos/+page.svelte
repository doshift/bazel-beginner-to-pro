<script lang="ts">
  import RecommendedBadge from '#lib/components/RecommendedBadge.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import { videoMeta } from '#lib/data/videos';
  import { VIDEO_LESSON } from '#lib/data/workedLessons';
  import { sortRecommended, topicsUsingVideo } from '#lib/navigation';
  import { appHref } from '#lib/paths';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { role } from '#lib/stores/role.svelte';
  import { ROLE_LABELS } from '#lib/components/roles';
  import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';

  const all = ANIMATION_VIDEOS.map((v) => ({ ...videoMeta(v.id), topics: topicsUsingVideo(v.id) }));
  // First client render must equal the prerender, so ordering waits for mount.
  const activeRole = $derived(mounted.value ? role.value : null);
  const videos = $derived(sortRecommended(all, activeRole));
</script>

<svelte:head>
  <title>Videos — Bazel Mastery</title>
</svelte:head>

<div class="space-y-8">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">Videos</h1>
    <p class="text-muted-foreground">Watch what changes inside a build. After each animation, open the matching diagram and write the syntax that describes it.</p>
  </header>

  <ul class="grid gap-3 sm:grid-cols-2">
    {#each videos as v (v.id)}
      <li>
        <Card.Root class="h-full">
          <Card.Header>
            <RecommendedBadge roles={v.roles} />
            <Card.Title><a href={appHref(`/videos/${v.id}`)} class="hover:underline">{v.title}</a></Card.Title>
            <Card.Description>{v.durationSec}s</Card.Description>
          </Card.Header>
          <Card.Content class="space-y-2 text-sm">
            <div class="flex flex-wrap gap-1">
              {#each v.roles as r (r)}<Badge variant="outline">{ROLE_LABELS[r]}</Badge>{/each}
            </div>
            {#if v.topics.length > 0}
              <p>
                In topic:
                {#each v.topics as t, i (t.id)}{i > 0 ? ', ' : ' '}<a href={appHref(`/learn/${t.id}`)} class="underline underline-offset-4">{t.title}</a>{/each}
              </p>
            {:else}
              <a class="underline underline-offset-4" href={appHref(`/labs/${VIDEO_LESSON[v.id]}`)}>Follow this example in the lab</a>
            {/if}
          </Card.Content>
        </Card.Root>
      </li>
    {/each}
  </ul>
</div>
