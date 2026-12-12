<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import { dagLayersSpec, earlyCutoffSpec } from '#lib/diagrams/skyframe';
  type Mode = 'layers' | 'sim';
  type Layer = 'target' | 'configured' | 'action';
  type Scenario = 'clean' | 'logic_edit' | 'comment_edit' | 'sibling_build';
  type NodeState = 'cached' | 'changed' | 'rerun' | 'pruned';

  let mode = $state<Mode>('sim');
  let layer = $state<Layer>('configured');
  let scenario = $state<Scenario>('comment_edit');

  const scenarioMeta: Record<Scenario, { title: string; summary: string; states: Record<string, NodeState> }> = {
    clean: {
      title: 'Warm Cached Build (Zero Edits)',
      summary: 'All SkyValue digests match disk. Zero actions execute — 0.2s turnaround.',
      states: { math_cc: 'cached', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'cached', act_ctrl: 'cached', act_link: 'cached', act_test: 'cached' }
    },
    logic_edit: {
      title: 'Edit Logic in math.cc',
      summary: 'math.cc digest changes -> CppCompile(math) produces a NEW math.o hash -> CppLink and Test MUST re-run. control.cc stays 100% cached!',
      states: { math_cc: 'changed', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'rerun', act_ctrl: 'cached', act_link: 'rerun', act_test: 'rerun' }
    },
    comment_edit: {
      title: 'Add Comment Only in math.cc (Early-Cutoff Pruning!)',
      summary: 'CppCompile(math) re-runs, but deterministic compilation produces an IDENTICAL math.o SHA-256. Skyframe triggers EARLY CUTOFF and skips CppLink & Test!',
      states: { math_cc: 'changed', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'rerun', act_ctrl: 'cached', act_link: 'pruned', act_test: 'pruned' }
    },
    sibling_build: {
      title: 'Edit Flag on Sibling Target //lib:control in BUILD',
      summary: 'PackageValue(//lib) dirties both targets, but //lib:math attributes are unchanged -> Skyframe prunes //lib:math and re-runs only control -> link -> test.',
      states: { math_cc: 'cached', ctrl_cc: 'cached', build_pkg: 'changed', act_math: 'pruned', act_ctrl: 'rerun', act_link: 'rerun', act_test: 'rerun' }
    }
  };

  const activeSim = $derived(scenarioMeta[scenario]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5 flex-wrap">
      <Button type="button" onclick={() => (mode = 'sim')} size="sm" variant={mode === 'sim' ? 'default' : 'outline'}>
        Skyframe Early-Cutoff Simulator
      </Button>
      <Button type="button" onclick={() => (mode = 'layers')} size="sm" variant={mode === 'layers' ? 'default' : 'outline'}>
        Compare The 3 DAG Layers
      </Button>
    </div>

    {#if mode === 'sim'}
      <div class="flex gap-[5px] flex-wrap">
        <Button type="button" onclick={() => (scenario = 'clean')} size="xs" variant={scenario === 'clean' ? 'default' : 'outline'}>No Edit</Button>
        <Button type="button" onclick={() => (scenario = 'logic_edit')} size="xs" variant={scenario === 'logic_edit' ? 'default' : 'outline'}>Edit math.cc Logic</Button>
        <Button type="button" onclick={() => (scenario = 'comment_edit')} size="xs" variant={scenario === 'comment_edit' ? 'default' : 'outline'}>Comment Only (Early Cutoff)</Button>
        <Button type="button" onclick={() => (scenario = 'sibling_build')} size="xs" variant={scenario === 'sibling_build' ? 'default' : 'outline'}>Edit Sibling BUILD</Button>
      </div>
    {:else}
      <div class="flex gap-[5px]">
        <Button type="button" onclick={() => (layer = 'target')} size="xs" variant={layer === 'target' ? 'default' : 'outline'}>1. Target (query)</Button>
        <Button type="button" onclick={() => (layer = 'configured')} size="xs" variant={layer === 'configured' ? 'default' : 'outline'}>2. Configured (cquery)</Button>
        <Button type="button" onclick={() => (layer = 'action')} size="xs" variant={layer === 'action' ? 'default' : 'outline'}>3. Action (aquery)</Button>
      </div>
    {/if}
  </div>

  {#if mode === 'sim'}
    {@const st = activeSim.states}
    <FlowDiagram spec={earlyCutoffSpec(st)} />

    <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
      <div class="font-semibold mb-1">{activeSim.title}</div>
      <div class="text-muted-foreground text-[13px]">{activeSim.summary}</div>
    </div>
  {:else}
    <FlowDiagram spec={dagLayersSpec(layer)} />
  {/if}
</div>
