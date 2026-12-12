<script lang="ts">
  import { SPRINT_STEPS } from './data/sprint';
  import { PATTERNS } from './data/patterns';
  import type { AnimationVideoId, VisualLabId, WorkbenchView } from './types/bazel';
  import SprintView from './components/SprintView.svelte';
  import AnimationStudioView from './components/AnimationStudioView.svelte';
  import VisualLabsView from './components/VisualLabsView.svelte';
  import PatternsView from './components/PatternsView.svelte';
  import WhiteboardView from './components/WhiteboardView.svelte';
  import ToolsView from './components/ToolsView.svelte';

  const STORAGE_KEY = 'bazel-48h-sprint-v4';

  function loadProgress(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  let view = $state<WorkbenchView>('sprint');
  let activeLabId = $state<VisualLabId>('c4-blueprint');
  let activeVideoId = $state<AnimationVideoId>('starlark-syntax-video');
  let selectedPatternId = $state<string>(PATTERNS[0].id);
  let completedStepIds = $state<string[]>(loadProgress());

  $effect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedStepIds));
    } catch {
      // Ignore quota errors
    }
  });

  const readinessPct = $derived(
    Math.round((completedStepIds.length / SPRINT_STEPS.length) * 100)
  );

  function toggleStep(id: string): void {
    completedStepIds = completedStepIds.includes(id)
      ? completedStepIds.filter((s) => s !== id)
      : [...completedStepIds, id];
  }

  function openLab(labId: VisualLabId): void {
    activeLabId = labId;
    view = 'labs';
  }

  function openVideo(videoId: AnimationVideoId): void {
    activeVideoId = videoId;
    view = 'animations';
  }

  function openPattern(patternId: string): void {
    selectedPatternId = patternId;
    view = 'patterns';
  }
</script>

<div class="workbench">
  <header class="topbar">
    <div class="brand">
      <span class="brand-badge">BAZEL 48H</span>
      <span>Visual Mastery Workbench</span>
    </div>

    <nav class="nav-tabs" aria-label="Workbench Views">
      <button type="button" class="nav-tab {view === 'sprint' ? 'active' : ''}" onclick={() => (view = 'sprint')}>
        1. 48h Sprint
      </button>
      <button type="button" class="nav-tab {view === 'animations' ? 'active' : ''}" onclick={() => (view = 'animations')}>
        2. Animation Studio (5)
      </button>
      <button type="button" class="nav-tab {view === 'labs' ? 'active' : ''}" onclick={() => (view = 'labs')}>
        3. Visual Labs (10)
      </button>
      <button type="button" class="nav-tab {view === 'patterns' ? 'active' : ''}" onclick={() => (view = 'patterns')}>
        4. Patterns ({PATTERNS.length})
      </button>
      <button type="button" class="nav-tab {view === 'whiteboard' ? 'active' : ''}" onclick={() => (view = 'whiteboard')}>
        5. Whiteboard (5)
      </button>
      <button type="button" class="nav-tab {view === 'tools' ? 'active' : ''}" onclick={() => (view = 'tools')}>
        6. .bazelrc & Triage
      </button>
    </nav>

    <div class="progress-pill">
      Sprint Ready: {completedStepIds.length}/{SPRINT_STEPS.length} ({readinessPct}%)
    </div>
  </header>

  {#if view === 'sprint'}
    <SprintView
      {completedStepIds}
      onToggleStep={toggleStep}
      onOpenLab={openLab}
      onOpenVideo={openVideo}
      onOpenPattern={openPattern}
      onOpenWhiteboard={() => (view = 'whiteboard')}
    />
  {:else if view === 'animations'}
    <AnimationStudioView {activeVideoId} onSelectVideo={(id) => (activeVideoId = id)} />
  {:else if view === 'labs'}
    <VisualLabsView {activeLabId} onSelectLab={(id) => (activeLabId = id)} />
  {:else if view === 'patterns'}
    <PatternsView {selectedPatternId} onSelectPattern={(id) => (selectedPatternId = id)} />
  {:else if view === 'whiteboard'}
    <WhiteboardView />
  {:else}
    <div class="workspace-body full">
      <ToolsView />
    </div>
  {/if}

  <footer class="statusbar">
    <span>Svelte 5 + TypeScript · 60-FPS Animation Studio + 10 Visual Labs</span>
    <span>Bundled C++ CLI Sandbox: ./hands-on-lab/</span>
  </footer>
</div>
