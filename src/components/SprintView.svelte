<script lang="ts">
  import { SKIP_LIST, SPRINT_STEPS } from '../data/sprint';
  import type { AnimationVideoId, VisualLabId } from '../types/bazel';
  import CodeBlockView from './CodeBlockView.svelte';

  interface Props {
    completedStepIds: string[];
    onToggleStep: (id: string) => void;
    onOpenLab: (labId: VisualLabId) => void;
    onOpenVideo: (videoId: AnimationVideoId) => void;
    onOpenPattern: (patternId: string) => void;
    onOpenWhiteboard: () => void;
  }

  let { completedStepIds, onToggleStep, onOpenLab, onOpenVideo, onOpenPattern, onOpenWhiteboard }: Props = $props();
  let selectedStepId = $state<string>(SPRINT_STEPS[0].id);
  let showSkipList = $state<boolean>(false);
  let selectedQuizOpt = $state<number | null>(null);

  $effect(() => {
    void selectedStepId;
    selectedQuizOpt = null;
  });

  const activeStep = $derived(
    SPRINT_STEPS.find((s) => s.id === selectedStepId) ?? SPRINT_STEPS[0]
  );

  const isDone = $derived(completedStepIds.includes(activeStep.id));
  const quizCorrect = $derived(
    selectedQuizOpt !== null && selectedQuizOpt === activeStep.gateQuestion.correctIndex
  );

  function goNext(): void {
    const idx = SPRINT_STEPS.findIndex((s) => s.id === activeStep.id);
    if (idx >= 0 && idx < SPRINT_STEPS.length - 1) {
      selectedStepId = SPRINT_STEPS[idx + 1].id;
    }
  }
</script>

<div class="workspace-body">
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-title">48-Hour Guided Sprint</div>
      <div class="progress-track">
        <div class="progress-fill" style="width:{Math.round((completedStepIds.length / SPRINT_STEPS.length) * 100)}%"></div>
      </div>
      <button type="button" class="chip {showSkipList ? 'active' : ''}" onclick={() => (showSkipList = !showSkipList)}>
        {showSkipList ? 'Hide' : 'Show'} What to Ruthlessly Skip ({SKIP_LIST.length})
      </button>
    </div>

    <div class="sidebar-list">
      <div class="sidebar-title" style="padding:6px 8px;">Day 1 · Core Engine & Caching (~8h)</div>
      {#each SPRINT_STEPS.filter((s) => s.day === 1) as step}
        {@const done = completedStepIds.includes(step.id)}
        <button
          type="button"
          class="list-item {activeStep.id === step.id ? 'active' : ''}"
          onclick={() => (selectedStepId = step.id)}
        >
          <div style="display:flex; justify-content:space-between; gap:6px;">
            <span class="list-item-title">D1.{step.blockNumber} · {step.title}</span>
            {#if done}<span style="color:var(--good);">✓</span>{/if}
          </div>
          <div class="list-item-sub">
            <span class="badge badge-accent">{step.durationLabel}</span>
            {#if step.labLinks.length > 0}<span>{step.labLinks.length} Visual {step.labLinks.length === 1 ? 'Lab' : 'Labs'}</span>{/if}
          </div>
        </button>
      {/each}

      <div class="sidebar-title" style="padding:10px 8px 6px;">Day 2 · Embedded, Migration & AI (~8h)</div>
      {#each SPRINT_STEPS.filter((s) => s.day === 2) as step}
        {@const done = completedStepIds.includes(step.id)}
        <button
          type="button"
          class="list-item {activeStep.id === step.id ? 'active' : ''}"
          onclick={() => (selectedStepId = step.id)}
        >
          <div style="display:flex; justify-content:space-between; gap:6px;">
            <span class="list-item-title">D2.{step.blockNumber} · {step.title}</span>
            {#if done}<span style="color:var(--good);">✓</span>{/if}
          </div>
          <div class="list-item-sub">
            <span class="badge badge-purple">{step.durationLabel}</span>
            {#if step.labLinks.length > 0}<span>{step.labLinks.length} Visual {step.labLinks.length === 1 ? 'Lab' : 'Labs'}</span>{/if}
          </div>
        </button>
      {/each}
    </div>
  </aside>

  <section class="editor-pane">
    {#if showSkipList}
      <div class="box" style="border-left:3px solid var(--warn);">
        <div class="box-title" style="color:var(--warn);">48-Hour Survival Rule: What to Ruthlessly Skip</div>
        <div class="two-col" style="margin-bottom:0;">
          {#each SKIP_LIST as item}
            <div style="font-size:12.5px;">
              <strong style="color:var(--bad);">✕ {item.topic}</strong>
              <div style="color:var(--text-secondary);">{item.reason}</div>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <div class="pane-header">
      <div>
        <div style="display:flex; gap:8px; align-items:center;">
          <span class="badge {activeStep.day === 1 ? 'badge-accent' : 'badge-purple'}">
            Day {activeStep.day} · Block {activeStep.blockNumber}
          </span>
          <span class="badge">{activeStep.durationLabel}</span>
        </div>
        <h1>{activeStep.title}</h1>
        <p class="pane-summary">{activeStep.visualGoal}</p>
      </div>

      <div style="display:flex; gap:8px;">
        <button type="button" class="btn {isDone ? 'btn-good' : ''}" onclick={() => onToggleStep(activeStep.id)}>
          {isDone ? '✓ Block Cleared' : 'Mark Block Done'}
        </button>
        {#if activeStep.id !== SPRINT_STEPS[SPRINT_STEPS.length - 1].id}
          <button type="button" class="btn" onclick={goNext}>Next Step →</button>
        {/if}
      </div>
    </div>

    <!-- Step 1: Launch Visual Lab & Anti-Patterns -->
    <div class="box" style="border-left:3px solid var(--good);">
      <div class="box-title" style="color:var(--good);">Step 1 · Learn Visually (Interactive Diagrams First)</div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        {#if activeStep.videoId}
          <button type="button" class="btn btn-good" onclick={() => onOpenVideo(activeStep.videoId!)}>
            🎬 Watch Animated Explainer Video
          </button>
        {/if}
        {#each activeStep.labLinks as link}
          <button type="button" class="btn btn-primary" onclick={() => onOpenLab(link.labId)}>
            ▶ {link.label}
          </button>
        {/each}
        {#if activeStep.id === 'd2-b4-whiteboard-drills'}
          <button type="button" class="btn btn-primary" onclick={onOpenWhiteboard}>
            ▶ Launch 5-Minute Whiteboard Drill Timer
          </button>
        {/if}
        {#each activeStep.patternIds as pid}
          <button type="button" class="btn" onclick={() => onOpenPattern(pid)}>
            Compare Anti-Pattern: {pid.split('-vs-')[0].replace(/-/g, ' ')}
          </button>
        {/each}
      </div>
      <ul class="bullet-list">
        {#each activeStep.keyTakeaways as point}
          <li>{point}</li>
        {/each}
      </ul>
    </div>

    <!-- Step 2: Optional Real CLI Muscle Memory -->
    {#if activeStep.handsOnCmds && activeStep.handsOnCmds.length > 0}
      <div class="box">
        <div class="box-title">Step 2 · 10-Minute Hands-On CLI Muscle Memory (uses bundled hands-on-lab/)</div>
        {#each activeStep.handsOnCmds as item}
          <CodeBlockView filename={item.note} code={item.cmd} />
        {/each}
      </div>
    {/if}

    <!-- Step 3: Gate Check Before Moving On -->
    <div class="box">
      <div class="box-title" style="color:var(--accent);">Step 3 · Gate Check (Pass Before Moving On)</div>
      <div style="font-weight:500; margin-bottom:8px;">{activeStep.gateQuestion.prompt}</div>
      <div class="quiz-options">
        {#each activeStep.gateQuestion.options as opt, idx}
          <button
            type="button"
            class="quiz-option {selectedQuizOpt === idx
              ? idx === activeStep.gateQuestion.correctIndex
                ? 'correct'
                : 'wrong'
              : selectedQuizOpt !== null && idx === activeStep.gateQuestion.correctIndex
                ? 'correct'
                : ''}"
            onclick={() => (selectedQuizOpt = idx)}
          >
            {String.fromCharCode(65 + idx)}. {opt}
          </button>
        {/each}
      </div>
      {#if selectedQuizOpt !== null}
        <div style="font-size:12.5px; color:var(--text-secondary); padding:8px 10px; background:var(--bg-code); border-radius:4px;">
          <strong style="color:{quizCorrect ? 'var(--good)' : 'var(--bad)'};">
            {quizCorrect ? 'Gate Passed.' : 'Review the Visual Lab:'}
          </strong>
          {' '}{activeStep.gateQuestion.explanation}
        </div>
      {/if}
    </div>
  </section>
</div>
