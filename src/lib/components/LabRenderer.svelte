<script lang="ts">
  import type { Component } from 'svelte';
  import type { VisualLabId } from '#lib/types/bazel';
  import WorkedLesson from './lesson/WorkedLesson.svelte';
  import LabInstallSetup from './labs/LabInstallSetup.svelte';
  import LabCommandFlow from './labs/LabCommandFlow.svelte';
  import LabC4Blueprint from './labs/LabC4Blueprint.svelte';
  import LabInternalsAndStructure from './labs/LabInternalsAndStructure.svelte';
  import LabStarlarkSyntax from './labs/LabStarlarkSyntax.svelte';
  import LabGatewayEcu from './labs/LabGatewayEcu.svelte';
  import LabSkyframeDags from './labs/LabSkyframeDags.svelte';
  import LabReleaseLifecycle from './labs/LabReleaseLifecycle.svelte';
  import LabStarlarkDebug from './labs/LabStarlarkDebug.svelte';
  import LabBuildEncyclopedia from './labs/LabBuildEncyclopedia.svelte';
  import LabCacheSimulator from './labs/LabCacheSimulator.svelte';
  import LabHashMathMerkle from './labs/LabHashMathMerkle.svelte';
  import LabCacheComparison from './labs/LabCacheComparison.svelte';
  import LabEmbeddedToolchains from './labs/LabEmbeddedToolchains.svelte';
  import LabExtendingPro from './labs/LabExtendingPro.svelte';
  import LabMakeParityHil from './labs/LabMakeParityHil.svelte';
  import LabAiGatedMigration from './labs/LabAiGatedMigration.svelte';

  const LAB_COMPONENTS: Record<VisualLabId, Component> = {
    'install-setup': LabInstallSetup,
    'command-execution-flow': LabCommandFlow,
    'c4-blueprint': LabC4Blueprint,
    'internals-structure': LabInternalsAndStructure,
    'starlark-syntax': LabStarlarkSyntax,
    'gateway-ecu-walkthrough': LabGatewayEcu,
    'skyframe-dags': LabSkyframeDags,
    'release-lifecycle': LabReleaseLifecycle,
    'starlark-debug-lab': LabStarlarkDebug,
    'build-encyclopedia': LabBuildEncyclopedia,
    'cache-bwob': LabCacheSimulator,
    'hash-math-merkle': LabHashMathMerkle,
    'cache-comparison': LabCacheComparison,
    'embedded-toolchains': LabEmbeddedToolchains,
    'extending-pro': LabExtendingPro,
    'make-parity-hil': LabMakeParityHil,
    'ai-gated-migration': LabAiGatedMigration
  };

  let { labId, flush = false, showLesson = true }: { labId: VisualLabId; flush?: boolean; showLesson?: boolean } = $props();

  const Lab = $derived(LAB_COMPONENTS[labId]);
</script>

{#if showLesson}
  <div class="mb-6"><WorkedLesson lessonId={labId} /></div>
{/if}
<div class="{flush ? 'diagram-canvas-flush' : 'diagram-canvas'} dark max-w-full min-w-0">
  <Lab />
</div>
