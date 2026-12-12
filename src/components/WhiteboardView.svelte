<script lang="ts">
  import { WHITEBOARD_DRILLS } from '../data/whiteboard';
  import LabSkyframeDags from './labs/LabSkyframeDags.svelte';
  import LabCacheSimulator from './labs/LabCacheSimulator.svelte';
  import LabEmbeddedToolchains from './labs/LabEmbeddedToolchains.svelte';
  import LabMakeParityHil from './labs/LabMakeParityHil.svelte';
  import LabAiGatedMigration from './labs/LabAiGatedMigration.svelte';

  let selectedId = $state<string>(WHITEBOARD_DRILLS[0].id);
  let secondsLeft = $state<number>(300);
  let running = $state<boolean>(false);
  let revealed = $state<boolean>(false);
  let checkedItems = $state<Record<string, boolean>>({});

  const drill = $derived(WHITEBOARD_DRILLS.find((d) => d.id === selectedId) ?? WHITEBOARD_DRILLS[0]);

  $effect(() => {
    void selectedId;
    secondsLeft = drill.timeMinutes * 60;
    running = false;
    revealed = false;
  });

  $effect(() => {
    if (!running) return;
    const handle = setInterval(() => {
      if (secondsLeft > 0) {
        secondsLeft -= 1;
      } else {
        running = false;
      }
    }, 1000);
    return () => clearInterval(handle);
  });

  const formattedTime = $derived(
    `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`
  );
</script>

<div class="workspace-body">
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-title">Day 2 · 5 Timed Whiteboard Drills</div>
    </div>
    <div class="sidebar-list">
      {#each WHITEBOARD_DRILLS as d}
        <button
          type="button"
          class="list-item {drill.id === d.id ? 'active' : ''}"
          onclick={() => (selectedId = d.id)}
        >
          <span class="list-item-title">Drill {d.order} · {d.title}</span>
          <div class="list-item-sub">
            <span class="badge badge-purple">{d.timeMinutes} min cold draw</span>
          </div>
        </button>
      {/each}
    </div>
  </aside>

  <section class="editor-pane">
    <div class="pane-header">
      <div>
        <span class="badge badge-purple">Whiteboard Rehearsal · Drill {drill.order}/5</span>
        <h1>{drill.title}</h1>
        <p class="pane-summary">{drill.prompt}</p>
      </div>

      <div style="display:flex; align-items:center; gap:8px;">
        <div class="timer-display" style="color:{secondsLeft < 60 ? 'var(--bad)' : 'var(--accent)'};">
          {formattedTime}
        </div>
        <button type="button" class="btn btn-primary" onclick={() => (running = !running)}>
          {running ? 'Pause' : 'Start 5m'}
        </button>
        <button type="button" class="btn" onclick={() => { running = false; secondsLeft = drill.timeMinutes * 60; }}>
          Reset
        </button>
      </div>
    </div>

    <div class="two-col">
      <div class="box">
        <div class="box-title" style="color:var(--good);">Self-Grade Drawing Checklist</div>
        {#each drill.mustDrawChecklist as item, i}
          {@const key = `${drill.id}-${i}`}
          <label class="checklist-row">
            <input type="checkbox" bind:checked={checkedItems[key]} />
            <span>{item}</span>
          </label>
        {/each}
      </div>

      <div class="box">
        <div class="box-title" style="color:var(--warn);">Tough Panel Follow-Up Probes</div>
        {#each drill.principalProbes as probe}
          <div style="margin-bottom:12px;">
            <div style="font-weight:600; font-size:13px; margin-bottom:4px;">Q: {probe.question}</div>
            {#if revealed}
              <div style="font-size:12.5px; color:var(--text-secondary); padding-left:10px; border-left:2px solid var(--good);">
                {probe.crispAnswer}
              </div>
            {:else}
              <div style="font-size:12px; color:var(--text-muted); font-style:italic;">
                Speak your answer out loud first, then click "Reveal Blueprint & Answers".
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </div>

    <div style="margin-bottom:14px;">
      <button type="button" class="btn {revealed ? 'btn-good' : 'btn-primary'}" onclick={() => (revealed = !revealed)}>
        {revealed ? 'Hide Visual Blueprint' : 'Reveal Visual Blueprint & Panel Answers'}
      </button>
    </div>

    {#if revealed}
      {#if drill.labId === 'skyframe-dags'}
        <LabSkyframeDags />
      {:else if drill.labId === 'cache-bwob'}
        <LabCacheSimulator />
      {:else if drill.labId === 'embedded-toolchains'}
        <LabEmbeddedToolchains />
      {:else if drill.labId === 'make-parity-hil'}
        <LabMakeParityHil />
      {:else}
        <LabAiGatedMigration />
      {/if}
    {/if}
  </section>
</div>
