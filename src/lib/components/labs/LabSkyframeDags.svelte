<script lang="ts">
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import { cutoffScenarios, dagLayersSpec, earlyCutoffSpec, type DagLayer, type Scenario } from '#lib/diagrams/skyframe';
  type Mode = 'layers' | 'sim';

  let mode = $state<Mode>('sim');
  let layer = $state<DagLayer>('target');
  let scenario = $state<Scenario>('comment_edit');

  const activeSim = $derived(cutoffScenarios[scenario]);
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
        <Button type="button" onclick={() => (scenario = 'logic_edit')} size="xs" variant={scenario === 'logic_edit' ? 'default' : 'outline'}>Edit router logic</Button>
        <Button type="button" onclick={() => (scenario = 'comment_edit')} size="xs" variant={scenario === 'comment_edit' ? 'default' : 'outline'}>Comment Only (Early Cutoff)</Button>
        <Button type="button" onclick={() => (scenario = 'sibling_build')} size="xs" variant={scenario === 'sibling_build' ? 'default' : 'outline'}>Change test sources</Button>
      </div>
    {:else}
      <div class="flex flex-wrap gap-[5px]">
        <Button type="button" onclick={() => (layer = 'target')} size="xs" variant={layer === 'target' ? 'default' : 'outline'}>1. Target (query)</Button>
        <Button type="button" onclick={() => (layer = 'configured')} size="xs" variant={layer === 'configured' ? 'default' : 'outline'}>2. Configured (cquery)</Button>
        <Button type="button" onclick={() => (layer = 'action')} size="xs" variant={layer === 'action' ? 'default' : 'outline'}>3. Action (aquery)</Button>
      </div>
    {/if}
  </div>

  {#if mode === 'sim'}
    {@const st = activeSim.states}
    <p class="mb-2 text-sm">Follow <code>//ivi/daemons/alert_daemon:alert_daemon_test</code> (unchanged <code>cluster_ui</code> &amp; <code>popup_overlay</code> stay cached). Click <strong>Edit 3 (Comment)</strong> to see Early Cutoff stop propagation.</p>
    <FlowDiagram spec={earlyCutoffSpec(st)} height={460} />

    <div class="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-muted-foreground">
      <span><span class="mr-1 inline-block size-2 rounded-full bg-[#f85149]"></span>Dirty Input</span>
      <span><span class="mr-1 inline-block size-2 rounded-full bg-[#e3b341]"></span>Re-Executed</span>
      <span><span class="mr-1 inline-block size-2 rounded-full bg-[#3fb950]"></span>Pruned / Skipped (Early Cutoff!)</span>
      <span><span class="mr-1 inline-block size-2 rounded-full bg-[#94a3b8]"></span>Untouched Cached</span>
    </div>

    <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
      <div class="font-semibold mb-1">{activeSim.title}</div>
      <div class="text-muted-foreground text-[13px]"><GlossaryText text={activeSim.summary} /></div>
    </div>
  {:else}
    <FlowDiagram spec={dagLayersSpec(layer)} height={460} />
  {/if}
</div>
