<script lang="ts">
  import { onMount } from 'svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import * as Select from '#lib/components/ui/select/index.js';
  import { Slider } from '#lib/components/ui/slider/index.js';
  import { Switch } from '#lib/components/ui/switch/index.js';
  import type { AnimationVideoId } from '#lib/types/bazel';
  import { VIDEO_LESSON } from '#lib/data/workedLessons';
  import WorkedLesson from './lesson/WorkedLesson.svelte';
  import { ANIMATION_VIDEOS, renderAnimationFrame } from '#lib/utils/animationEngine';
  import { createRecordingController, type RecorderLike, type RecordingController } from '#lib/videoRecorder';

  let { videoId, autoplay = false, active = true, showLesson = true }: {
    videoId: AnimationVideoId; autoplay?: boolean; active?: boolean; showLesson?: boolean;
  } = $props();

  const SPEEDS = [0.75, 1, 1.5];

  let canvasEl = $state<HTMLCanvasElement | null>(null);
  // Initial value only; the page keys this component on videoId, so a new video remounts.
  // svelte-ignore state_referenced_locally
  let isPlaying = $state(autoplay);
  let currentTime = $state(0);
  let speed = $state(1);
  let voiceEnabled = $state(false);
  let recording = $state(false);
  let recordStatus = $state('');
  let lastSpokenChapter = $state(-1);
  // While the user drags the seek slider the loop must not fight the thumb.
  let seeking = $state(false);

  let recorder: RecordingController | null = null;

  const video = $derived(ANIMATION_VIDEOS.find((v) => v.id === videoId) ?? ANIMATION_VIDEOS[0]);
  const chapterIdx = $derived.by(() => {
    let idx = 0;
    for (let i = 0; i < video.chapters.length; i++) {
      if (currentTime >= video.chapters[i].timeSec) idx = i;
    }
    return idx;
  });
  const chapter = $derived(video.chapters[chapterIdx] ?? video.chapters[0]);

  const hasSpeech = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Pause playback & speech whenever the enclosing slide scrolls out of view.
  $effect(() => {
    if (!active) {
      isPlaying = false;
      if (hasSpeech()) window.speechSynthesis.cancel();
    }
  });

  // Optional browser speech narration synced to chapters.
  $effect(() => {
    if (!active || !voiceEnabled || !isPlaying) {
      if (hasSpeech()) window.speechSynthesis.cancel();
      return;
    }
    if (chapterIdx !== lastSpokenChapter) {
      lastSpokenChapter = chapterIdx;
      if (hasSpeech()) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(chapter.caption);
        utter.rate = Math.min(1.35, Math.max(0.85, speed));
        window.speechSynthesis.speak(utter);
      }
    }
  });

  // Draw the current frame on time/video changes, and run rAF only while actively playing.
  $effect(() => {
    const canvas = canvasEl;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderAnimationFrame(ctx, video.id, canvas.width, currentTime);

    if (!active || !isPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      if (!seeking) {
        const next = currentTime + dt * speed;
        currentTime = next >= video.durationSec ? 0 : next;
      }
      renderAnimationFrame(ctx, video.id, canvas.width, currentTime);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  });

  onMount(() => {
    const endSeek = () => (seeking = false);
    window.addEventListener('pointerup', endSeek);
    window.addEventListener('pointercancel', endSeek);
    return () => {
      window.removeEventListener('pointerup', endSeek);
      window.removeEventListener('pointercancel', endSeek);
      // Leaving mid-narration / mid-recording: no speech, no late download.
      if (hasSpeech()) window.speechSynthesis.cancel();
      recorder?.stop();
      recorder = null;
    };
  });

  function jumpTo(timeSec: number): void {
    currentTime = timeSec;
    lastSpokenChapter = -1;
  }

  function exportWebm(): void {
    if (!canvasEl || typeof MediaRecorder === 'undefined') {
      recordStatus = 'Browser MediaRecorder unavailable for WebM export.';
      return;
    }
    const canvas = canvasEl;
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    recording = true;
    recordStatus = `Recording full ${video.durationSec}s animation to .webm...`;
    currentTime = 0;
    speed = 1;
    isPlaying = true;
    const fileName = `${video.id}.webm`;

    recorder = createRecordingController({
      mime,
      durationMs: video.durationSec * 1000,
      createRecorder: () =>
        new MediaRecorder(canvas.captureStream(30), { mimeType: mime }) as unknown as RecorderLike,
      onComplete: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        recording = false;
        recordStatus = `Downloaded ${fileName}!`;
        recorder = null;
      },
    });
    recorder.start();
  }
</script>

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <Badge>{video.badge}</Badge>
      <span class="text-muted-foreground text-sm"><GlossaryText text={video.subtitle} /></span>
    </div>
    <div class="flex flex-wrap items-center gap-4">
      <label class="flex items-center gap-2 text-sm">
        <Switch bind:checked={voiceEnabled} aria-label="Narration" />
        Narration
      </label>
      <Button size="sm" disabled={recording} onclick={exportWebm}>
        {recording ? 'Recording WebM...' : 'Export .webm'}
      </Button>
    </div>
  </div>

  {#if recordStatus}
    <p role="status" class="border-l-2 py-1 pl-3 text-sm">{recordStatus}</p>
  {/if}

  <canvas
    bind:this={canvasEl}
    width="900"
    height="460"
    aria-label="{video.title} animated explainer"
    class="border-border mx-auto block max-h-[48vh] w-auto max-w-full rounded-md border"
  ></canvas>

  <div class="flex flex-wrap items-center gap-3">
    <Button size="sm" aria-pressed={isPlaying} onclick={() => (isPlaying = !isPlaying)}>
      {isPlaying ? 'Pause' : 'Play'}
    </Button>
    <Button size="sm" variant="outline" onclick={() => jumpTo(0)}>Replay</Button>
    <div class="min-w-40 flex-1" onpointerdown={() => (seeking = true)} role="presentation">
      <Slider
        type="single"
        min={0}
        max={video.durationSec}
        step={0.1}
        value={currentTime}
        onValueChange={(v) => jumpTo(v)}
        aria-label="Seek"
      />
    </div>
    <span class="text-muted-foreground font-mono text-xs tabular-nums">
      {currentTime.toFixed(1)}s / {video.durationSec}s
    </span>
    <Select.Root type="single" value={String(speed)} onValueChange={(v) => (speed = Number(v))}>
      <Select.Trigger size="sm" class="w-20" aria-label="Playback speed">{speed}x</Select.Trigger>
      <Select.Content>
        {#each SPEEDS as s (s)}
          <Select.Item value={String(s)}>{s}x</Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
  </div>

  <div class="bg-muted/50 space-y-1 rounded-md p-3">
    <div class="flex items-center justify-between gap-2">
      <strong>{chapter.title}</strong>
      <Badge variant="outline">Chapter {chapterIdx + 1}/{video.chapters.length}</Badge>
    </div>
    <p class="text-sm"><GlossaryText text={chapter.caption} /></p>
  </div>

  <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
    {#each video.chapters as ch, i (ch.timeSec)}
      <li>
        <Button
          variant={i === chapterIdx ? 'secondary' : 'outline'}
          class="h-auto w-full flex-col items-start gap-0.5 py-2 text-left whitespace-normal"
          aria-current={i === chapterIdx}
          onclick={() => jumpTo(ch.timeSec)}
        >
          <span class="font-medium">{ch.title}</span>
          <span class="text-muted-foreground text-xs font-normal">Starts at {ch.timeSec}s</span>
        </Button>
      </li>
    {/each}
  </ul>
</div>
{#if showLesson}
  <details class="mt-4 rounded-lg border p-3">
    <summary class="cursor-pointer font-semibold">From the animation to the Bazel syntax</summary>
    <div class="mt-3"><WorkedLesson lessonId={VIDEO_LESSON[videoId]} /></div>
  </details>
{/if}
