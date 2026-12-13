<script lang="ts">
  import '@xyflow/svelte/dist/style.css';
  import { onMount, untrack } from 'svelte';
  import { Controls, SvelteFlow, type EdgeTypes, type NodeTypes } from '@xyflow/svelte';
  import { layoutDiagram, patchEdgeData, patchNodeData, structureKey, validateSpec, type ElkLike } from '#lib/diagrams/layout';
  import type { DiagramSpec, FlowEdge, FlowNode } from '#lib/diagrams/types';
  import DiagramNode from './DiagramNode.svelte';
  import GroupNode from './GroupNode.svelte';
  import RoutedEdge from './RoutedEdge.svelte';
  import { setDiagramSelect } from './context';

  let {
    spec,
    selectedId = null,
    onSelect,
    height = 470
  }: {
    spec: DiagramSpec;
    selectedId?: string | null;
    onSelect?: (id: string) => void;
    height?: number;
  } = $props();

  const nodeTypes = { diagram: DiagramNode, group: GroupNode } as NodeTypes;
  const edgeTypes = { diagram: RoutedEdge } as EdgeTypes;

  let elk = $state.raw<ElkLike | null>(null);
  let nodes = $state.raw<FlowNode[]>([]);
  let edges = $state.raw<FlowEdge[]>([]);
  /** structureKey of the layout currently shown; null until the first layout finishes. */
  let laidOutKey = $state<string | null>(null);
  let failed = $state(false);
  const hintId = $derived(`diagram-hint-${spec.id}`);

  function fail(error: unknown): void {
    console.error(`Diagram "${spec.id}" failed to load`, error, validateSpec(spec));
    failed = true;
  }

  const key = $derived(structureKey(spec));
  // Signatures of the non-structural data, read deeply so in-place spec changes are noticed too.
  const nodeDataSig = $derived(
    JSON.stringify([selectedId, spec.nodes.map((n) => [n.id, n.label, n.sublabel, n.tone, n.selectable])])
  );
  const edgeDataSig = $derived(
    JSON.stringify(spec.edges.map((e) => [e.id, e.label, e.tone, e.dashed, e.animated, e.hidden, e.hideLabel]))
  );

  setDiagramSelect((id) => onSelect?.(id));

  /** Clicking a decorative node selects its nearest selectable ancestor (e.g. a phase group). */
  function selectFromClick(id: string): void {
    const byId = new Map(spec.nodes.map((n) => [n.id, n]));
    let cur = byId.get(id);
    while (cur && cur.selectable === false) cur = cur.parent === undefined ? undefined : byId.get(cur.parent);
    if (cur) onSelect?.(cur.id);
  }

  onMount(() => {
    let cancelled = false;
    import('elkjs/lib/elk.bundled.js')
      .then(({ default: ELK }) => {
        if (!cancelled) elk = new ELK();
      })
      .catch((error: unknown) => {
        if (!cancelled) fail(error);
      });
    return () => {
      cancelled = true;
    };
  });

  // Re-run ELK only when the structure changes (or ELK first becomes available).
  $effect(() => {
    const k = key;
    const engine = elk;
    if (!engine) return;
    let stale = false;
    layoutDiagram(
      untrack(() => spec),
      engine
    )
      .then((result) => {
        if (stale) return;
        untrack(() => {
          nodes = patchNodeData(result.nodes, spec, selectedId ?? null);
          edges = patchEdgeData(result.edges, spec);
        });
        failed = false;
        laidOutKey = k;
      })
      .catch((error: unknown) => {
        if (!stale) fail(error);
      });
    return () => {
      stale = true;
    };
  });

  // Tone / text / selection changes: patch node and edge data in place, no layout.
  $effect(() => {
    void nodeDataSig;
    if (laidOutKey === null || laidOutKey !== key) return;
    untrack(() => {
      const next = patchNodeData(nodes, spec, selectedId ?? null);
      if (next.some((n, i) => n !== nodes[i])) nodes = next;
    });
  });

  $effect(() => {
    void edgeDataSig;
    if (laidOutKey === null || laidOutKey !== key) return;
    untrack(() => {
      edges = patchEdgeData(edges, spec);
    });
  });
</script>

<div
  class="diagram-flow"
  role="region"
  aria-label={spec.title}
  aria-describedby={hintId}
  style:height="{height}px"
>
  <span id={hintId} class="sr-only">Press Enter or Space on a node to inspect it.</span>
  {#if failed}
    <div class="placeholder error" role="alert">Diagram failed to load</div>
  {:else if laidOutKey !== null}
    {#key laidOutKey}
      <SvelteFlow
        bind:nodes
        bind:edges
        {nodeTypes}
        {edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.05, maxZoom: 1.15 }}
        minZoom={0.2}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        zoomOnScroll={false}
        preventScrolling={false}
        forceColorMode="dark"
        style="--xy-background-color: transparent;"
        ariaLabelConfig={{ 'node.a11yDescription.default': 'Press Enter or Space on a node to inspect it.' }}
        onnodeclick={({ node }) => selectFromClick(node.id)}
      >
        <Controls showLock={false} />
      </SvelteFlow>
    {/key}
    <div class="pointer-events-none absolute right-2 bottom-2 rounded border border-border/60 bg-background/85 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
      Use +/- controls to zoom · Drag to pan
    </div>
  {:else}
    <div class="placeholder" aria-hidden="true">Loading diagram…</div>
  {/if}
</div>

<style>
  .diagram-flow {
    position: relative;
    width: 100%;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .placeholder.error {
    color: #f85149;
    border-color: #f85149;
  }
  .placeholder {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed #334155;
    border-radius: 8px;
    color: #64748b;
    font-size: 12px;
  }
  /* Our `group` type replaces Svelte Flow's built-in group node: drop its default box styling. */
  .diagram-flow :global(.svelte-flow__node-group) {
    padding: 0;
    border: none;
    border-radius: 8px;
    background: transparent;
    box-shadow: none;
  }
  .diagram-flow :global(.svelte-flow__edge-label) {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
</style>
