<script lang="ts">
  import VideoPlayer from '#lib/components/VideoPlayer.svelte';
  import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';
  import { VIDEO_LESSON } from '#lib/data/workedLessons';
  import { topicsUsingLab, topicsUsingVideo } from '#lib/navigation';
  import { appHref } from '#lib/paths';

  let { data } = $props();

  const video = $derived(data.video);
  const subtitle = $derived(ANIMATION_VIDEOS.find((v) => v.id === video.id)?.subtitle);
  const topics = $derived.by(() => {
    const embedded = topicsUsingVideo(video.id);
    return embedded.length ? embedded : topicsUsingLab(VIDEO_LESSON[video.id]);
  });
</script>

<svelte:head>
  <title>{video.title} — Bazel Mastery</title>
</svelte:head>

<article class="space-y-6">
  <header class="space-y-2">
    <h1 class="text-3xl font-bold tracking-tight">{video.title}</h1>
    {#if subtitle}<p class="text-muted-foreground">{subtitle}</p>{/if}
    {#if topics.length > 0}
      <p class="text-sm">
        Back to the story:
        {#each topics as t, i (t.id)}{i > 0 ? ', ' : ' '}<a href={appHref(`/learn/${t.id}`)} class="underline underline-offset-4">{t.title}</a>{/each}
      </p>
    {/if}
  </header>

  {#key video.id}
    <VideoPlayer videoId={video.id} autoplay />
  {/key}
</article>
