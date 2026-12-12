<script lang="ts">
  import { ANIMATION_VIDEOS, renderAnimationFrame } from '../utils/animationEngine';
  import type { AnimationVideoId } from '../types/bazel';

  interface Props {
    activeVideoId: AnimationVideoId;
    onSelectVideo: (id: AnimationVideoId) => void;
  }

  let { activeVideoId, onSelectVideo }: Props = $props();

  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let isPlaying = $state<boolean>(true);
  let currentTime = $state<number>(0);
  let speed = $state<number>(1);
  let voiceEnabled = $state<boolean>(false);
  let recording = $state<boolean>(false);
  let recordStatus = $state<string>('');
  let lastSpokenChapter = $state<number>(-1);

  const activeVideo = $derived(
    ANIMATION_VIDEOS.find((v) => v.id === activeVideoId) ?? ANIMATION_VIDEOS[0]
  );

  const activeChapterIdx = $derived.by(() => {
    let idx = 0;
    for (let i = 0; i < activeVideo.chapters.length; i++) {
      if (currentTime >= activeVideo.chapters[i].timeSec) idx = i;
    }
    return idx;
  });

  const activeChapter = $derived(activeVideo.chapters[activeChapterIdx] ?? activeVideo.chapters[0]);

  $effect(() => {
    void activeVideoId;
    currentTime = 0;
    isPlaying = true;
    lastSpokenChapter = -1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  // Optional browser speech narration synced to chapters
  $effect(() => {
    if (!voiceEnabled || !isPlaying) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    if (activeChapterIdx !== lastSpokenChapter) {
      lastSpokenChapter = activeChapterIdx;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(activeChapter.caption);
        utter.rate = Math.min(1.35, Math.max(0.85, speed));
        window.speechSynthesis.speak(utter);
      }
    }
  });

  // 60-FPS Animation Loop
  $effect(() => {
    const canvas = canvasEl;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlaying) {
        const next = currentTime + dt * speed;
        currentTime = next >= activeVideo.durationSec ? 0 : next;
      }

      renderAnimationFrame(ctx, activeVideo.id, canvas.width, currentTime);
      rafId = requestAnimationFrame(frame);
    };

    renderAnimationFrame(ctx, activeVideo.id, canvas.width, currentTime);
    rafId = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(rafId);
  });

  function jumpToChapter(timeSec: number): void {
    currentTime = timeSec;
    lastSpokenChapter = -1;
  }

  function exportWebmVideo(): void {
    if (!canvasEl || typeof MediaRecorder === 'undefined') {
      recordStatus = 'Browser MediaRecorder unavailable for WebM export.';
      return;
    }
    recording = true;
    recordStatus = `Recording full ${activeVideo.durationSec}s animation to .webm...`;
    currentTime = 0;
    speed = 1;
    isPlaying = true;

    const stream = canvasEl.captureStream(30);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeVideo.id}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      recording = false;
      recordStatus = `Downloaded ${activeVideo.id}.webm!`;
    };

    recorder.start();
    setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop();
    }, activeVideo.durationSec * 1000);
  }
</script>

<div class="workspace-body">
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-title">Animated Explainer Videos (5)</div>
    </div>
    <div class="sidebar-list">
      {#each ANIMATION_VIDEOS as vid}
        <button
          type="button"
          class="list-item {activeVideo.id === vid.id ? 'active' : ''}"
          onclick={() => onSelectVideo(vid.id)}
        >
          <span class="list-item-title">▶ {vid.order}. {vid.title}</span>
          <div class="list-item-sub">
            <span class="badge badge-accent">{vid.badge}</span>
            <span>{vid.durationSec}s</span>
          </div>
        </button>
      {/each}
    </div>
  </aside>

  <section class="editor-pane">
    <div class="pane-header">
      <div>
        <span class="badge badge-accent">60-FPS Animated Video · {activeVideo.badge}</span>
        <h1>{activeVideo.title}</h1>
        <p class="pane-summary">{activeVideo.subtitle}</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn {voiceEnabled ? 'btn-good' : ''}" onclick={() => (voiceEnabled = !voiceEnabled)}>
          {voiceEnabled ? '🔊 Narration: ON' : '🔇 Narration: OFF'}
        </button>
        <button type="button" class="btn btn-primary" disabled={recording} onclick={exportWebmVideo}>
          {recording ? '● Recording WebM...' : '⬇ Export .webm Video'}
        </button>
      </div>
    </div>

    {#if recordStatus}
      <div class="box" style="padding:8px 12px; border-left:3px solid var(--good); font-size:12.5px;">
        {recordStatus}
      </div>
    {/if}

    <div class="diagram-stage" style="padding:12px;">
      <canvas
        bind:this={canvasEl}
        width="900"
        height="460"
        style="width:100%; height:auto; display:block; border-radius:4px; border:1px solid var(--border);"
      ></canvas>

      <!-- Video Transport Controls -->
      <div style="display:flex; align-items:center; gap:10px; margin-top:12px; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" onclick={() => (isPlaying = !isPlaying)}>
          {isPlaying ? '⏸ Pause' : '▶ Play'}
        </button>
        <button type="button" class="btn" onclick={() => jumpToChapter(0)}>↺ Replay</button>

        <input
          type="range"
          min="0"
          max={activeVideo.durationSec}
          step="0.1"
          style="flex:1; min-width:160px;"
          bind:value={currentTime}
        />

        <span style="font-family:var(--font-mono); font-size:12px; color:var(--text-secondary);">
          {currentTime.toFixed(1)}s / {activeVideo.durationSec}s
        </span>

        <div style="display:flex; gap:4px;">
          {#each [0.75, 1, 1.5] as s}
            <button type="button" class="chip {speed === s ? 'active' : ''}" onclick={() => (speed = s)}>
              {s}x
            </button>
          {/each}
        </div>
      </div>

      <!-- Synchronized Subtitle Caption Bar -->
      <div class="inspector-bar" style="margin-top:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <strong style="color:var(--accent);">{activeChapter.title}</strong>
          <span class="badge">Chapter {activeChapterIdx + 1}/{activeVideo.chapters.length}</span>
        </div>
        <div style="font-size:13.5px; color:var(--text-primary);">{activeChapter.caption}</div>
      </div>

      <!-- Clickable Chapter Strip -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px; margin-top:12px;">
        {#each activeVideo.chapters as ch, i}
          <button
            type="button"
            class="list-item {activeChapterIdx === i ? 'active' : ''}"
            style="border:1px solid {activeChapterIdx === i ? 'var(--accent)' : 'var(--border)'}; background:var(--bg-surface);"
            onclick={() => jumpToChapter(ch.timeSec)}
          >
            <span class="list-item-title">{ch.title}</span>
            <span class="list-item-sub">Starts at {ch.timeSec}s</span>
          </button>
        {/each}
      </div>
    </div>
  </section>
</div>
