<script lang="ts">
  import type { Component } from 'svelte';
  import type { VisualLabId } from '#lib/types/bazel';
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

  const LAB_COMPONENTS: Record<VisualLabId, Component> = {
    'c4-blueprint': LabC4Blueprint,
    'internals-structure': LabInternalsAndStructure,
    'starlark-syntax': LabStarlarkSyntax,
    'skyframe-dags': LabSkyframeDags,
    'cache-bwob': LabCacheSimulator,
    'hash-math-merkle': LabHashMathMerkle,
    'cache-comparison': LabCacheComparison,
    'embedded-toolchains': LabEmbeddedToolchains,
    'make-parity-hil': LabMakeParityHil,
    'ai-gated-migration': LabAiGatedMigration
  };

  let { labId }: { labId: VisualLabId } = $props();

  const Lab = $derived(LAB_COMPONENTS[labId]);
</script>

<div class="diagram-canvas dark max-w-full min-w-0">
  <Lab />
</div>
