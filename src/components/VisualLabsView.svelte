<script lang="ts">
  import type { VisualLabId } from '../types/bazel';
  import LabC4Blueprint from './labs/LabC4Blueprint.svelte';
  import LabInternalsAndStructure from './labs/LabInternalsAndStructure.svelte';
  import LabStarlarkSyntax from './labs/LabStarlarkSyntax.svelte';
  import LabSkyframeDags from './labs/LabSkyframeDags.svelte';
  import LabCacheSimulator from './labs/LabCacheSimulator.svelte';
  import LabHashMathMerkle from './labs/LabHashMathMerkle.svelte';
  import LabCacheComparison from './labs/LabCacheComparison.svelte';
  import LabEmbeddedToolchains from './labs/LabEmbeddedToolchains.svelte';
  import LabMakeParityHil from './labs/LabMakeParityHil.svelte';
  import LabAiGatedMigration from './labs/LabAiGatedMigration.svelte';

  interface Props {
    activeLabId: VisualLabId;
    onSelectLab: (id: VisualLabId) => void;
  }

  let { activeLabId, onSelectLab }: Props = $props();

  const labs: { id: VisualLabId; day: string; title: string; subtitle: string }[] = [
    { id: 'c4-blueprint', day: 'Day 1', title: '1. C4 Architecture Blueprint', subtitle: 'L1 Context -> L4 Skyframe' },
    { id: 'internals-structure', day: 'Day 1', title: '2. Languages & Directory Layout', subtitle: 'C++/Java/Starlark + Repo & Output Trees' },
    { id: 'starlark-syntax', day: 'Day 1', title: '3. Starlark Language & Syntax', subtitle: 'MODULE · BUILD · Rules · Macros · Aspects' },
    { id: 'skyframe-dags', day: 'Day 1', title: '4. 3-Layer DAGs & Pruning', subtitle: 'Early-Cutoff Simulator' },
    { id: 'cache-bwob', day: 'Day 1', title: '5. Combined Cache & BwoB', subtitle: '4-Tier Decision Simulator' },
    { id: 'hash-math-merkle', day: 'Day 1', title: '6. SHA-256 Merkle & Hash Math', subtitle: 'Live Hashing + Avalanche Effect' },
    { id: 'cache-comparison', day: 'Day 1', title: '7. Bazel vs Yocto vs ccache', subtitle: 'Cache Showdown + Wiring ccache' },
    { id: 'embedded-toolchains', day: 'Day 2', title: '8. Embedded Toolchains & FlexLM', subtitle: 'Host Exec vs ARM Target' },
    { id: 'make-parity-hil', day: 'Day 2', title: '9. Make Parity, ISO 26262 & HIL', subtitle: 'Normalized ELF & 3 Phases' },
    { id: 'ai-gated-migration', day: 'Day 2', title: '10. Gated AI Migration Oracle', subtitle: 'Hallucination Catch & ROI' }
  ];

  const currentMeta = $derived(labs.find((l) => l.id === activeLabId) ?? labs[0]);
</script>

<div class="workspace-body">
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-title">10 Interactive Visual Labs</div>
    </div>
    <div class="sidebar-list">
      {#each labs as lab}
        <button
          type="button"
          class="list-item {activeLabId === lab.id ? 'active' : ''}"
          onclick={() => onSelectLab(lab.id)}
        >
          <span class="list-item-title">{lab.title}</span>
          <div class="list-item-sub">
            <span class="badge {lab.day === 'Day 1' ? 'badge-accent' : 'badge-purple'}">{lab.day}</span>
            <span>{lab.subtitle}</span>
          </div>
        </button>
      {/each}
    </div>
  </aside>

  <section class="editor-pane">
    <div class="pane-header">
      <div>
        <span class="badge badge-accent">{currentMeta.day} · Interactive Lab</span>
        <h1>{currentMeta.title}</h1>
        <p class="pane-summary">Explore visually, edit live inputs, and verify production patterns.</p>
      </div>
    </div>

    {#if activeLabId === 'c4-blueprint'}
      <LabC4Blueprint />
    {:else if activeLabId === 'internals-structure'}
      <LabInternalsAndStructure />
    {:else if activeLabId === 'starlark-syntax'}
      <LabStarlarkSyntax />
    {:else if activeLabId === 'skyframe-dags'}
      <LabSkyframeDags />
    {:else if activeLabId === 'cache-bwob'}
      <LabCacheSimulator />
    {:else if activeLabId === 'hash-math-merkle'}
      <LabHashMathMerkle />
    {:else if activeLabId === 'cache-comparison'}
      <LabCacheComparison />
    {:else if activeLabId === 'embedded-toolchains'}
      <LabEmbeddedToolchains />
    {:else if activeLabId === 'make-parity-hil'}
      <LabMakeParityHil />
    {:else}
      <LabAiGatedMigration />
    {/if}
  </section>
</div>
