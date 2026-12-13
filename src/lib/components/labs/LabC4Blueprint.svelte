<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { C4_L1, C4_L2, C4_L3, C4_L4 } from '#lib/diagrams/c4';
  type C4Level = 'L1' | 'L2' | 'L3' | 'L4';

  interface NodeInfo {
    id: string;
    title: string;
    tag: string;
    bullets: string[];
  }

  let level = $state<C4Level>('L2');
  let selectedId = $state<string>('jvm');

  const nodeDetails: Record<string, NodeInfo> = {
    dev: { id: 'dev', title: 'Developers & CI Pipelines', tag: 'L1 · Actors', bullets: ['Run bazel build / test / query / aquery', 'CI runs --config=ci to populate shared remote cache & publish BEP'] },
    bazel: { id: 'bazel', title: 'Bazel Build System', tag: 'L1 · Core System', bullets: ['Stateful client-server graph engine', 'Converts BUILD files into deterministic, cacheable Actions'] },
    bcr: { id: 'bcr', title: 'BCR & Internal Mirrors', tag: 'L1 · External Registry', bullets: ['Resolved via Bzlmod + Minimal Version Selection (MVS)', 'Pinned by SHA-256 in MODULE.bazel.lock'] },
    rbe: { id: 'rbe', title: 'Remote Cache & RBE Cluster', tag: 'L1 · REAPI v2 (gRPC)', bullets: ['Action Cache (AC) + Content-Addressable Store (CAS)', 'Horizontally executes sandboxed compiles/tests across Linux pools'] },
    bes: { id: 'bes', title: 'Build Event Service (BES)', tag: 'L1 · Observability', bullets: ['Receives Build Event Protocol (BEP) protobuf streams', 'Powers p95 latency, cache hit rate, flake & provenance dashboards'] },

    cli: { id: 'cli', title: 'Bazel C++ Client (Launcher)', tag: 'L2 · Native Binary', bullets: ['Fast short-lived binary; finds MODULE.bazel root', 'Starts or connects to matching JVM server over local gRPC'] },
    jvm: { id: 'jvm', title: 'Bazel JVM Server (Stateful Daemon)', tag: 'L2 · Long-Lived RAM Cache', bullets: ['Holds entire Skyframe DAG & parsed packages in memory between runs', 'Eliminates re-parsing untouched BUILD files on incremental edits'] },
    sandbox: { id: 'sandbox', title: 'Local Sandboxes & Workers', tag: 'L2 · Isolation', bullets: ['Linux namespaces / sandbox-exec expose ONLY declared inputs', 'Persistent Workers keep heavy compilers warm across actions'] },
    disk: { id: 'disk', title: 'output_base & --disk_cache', tag: 'L2 · Local SSD', bullets: ['bazel-out/ holds current workspace outputs', '--disk_cache survives bazel clean & Git branch switches'] },

    skyframe: { id: 'skyframe', title: 'Skyframe Engine + Skymeld', tag: 'L3 · Incremental Core', bullets: ['Memoized DAG of immutable SkyKey -> SkyValue nodes', 'Skymeld overlaps Analysis & Execution to cut wall-clock latency'] },
    bzlmod: { id: 'bzlmod', title: 'Bzlmod & Repo Resolver', tag: 'L3 · External Deps', bullets: ['Deterministic MVS resolution (replaced WORKSPACE)', 'Module Extensions bridge pip/Maven/proprietary compiler tarballs'] },
    starlark: { id: 'starlark', title: 'Starlark Engine (Rules/Macros/Aspects)', tag: 'L3 · Extensibility', bullets: ['Pure metadata execution during Analysis (no file I/O)', 'Providers + O(1) depsets; Symbolic Macros & non-invasive Aspects'] },
    platforms: { id: 'platforms', title: 'Platforms, Toolchains & Transitions', tag: 'L3 · Cross-Compile', bullets: ['Separates Execution (host) from Target (ECU) platforms', 'cfg="exec" builds host codegen tools cleanly inside ARM builds'] },
    scheduler: { id: 'scheduler', title: 'Execution Scheduler & Spawn Router', tag: 'L3 · Cache & Dispatch', bullets: ['Checks Workspace -> Disk -> Remote Cache before executing', 'Supports Sandboxing, Workers, RBE, Dynamic Exec & BwoB'] },
    query: { id: 'query', title: 'Graph Query Engine', tag: 'L3 · Introspection', bullets: ['bazel query (Target), cquery (Configured), aquery (Action)', 'Powers selective CI testing & dependency audits'] },

    l4_load: { id: 'l4_load', title: 'Phase 1: Loading (FileState -> PackageValue)', tag: 'L4 · Skyframe', bullets: ['lstat() dirty checks & BUILD file parsing', 'Expands Symbolic Macros into raw Target nodes'] },
    l4_an: { id: 'l4_an', title: 'Phase 2: Analysis (ConfiguredTargetValue)', tag: 'L4 · Skyframe', bullets: ['Pairs Target + Platform/Flags; resolves select() & toolchains', 'Runs Starlark rules on metadata to emit lazy Action Graph'] },
    l4_ex: { id: 'l4_ex', title: 'Phase 3: Execution (ActionExecutionValue)', tag: 'L4 · Skyframe', bullets: ['Hashes inputs -> checks AC/CAS -> spawns compiler on miss', 'Compares output SHA-256 for Early-Cutoff Change Pruning'] }
  };

  function pickLevel(next: C4Level): void {
    level = next;
    if (next === 'L1') selectedId = 'bazel';
    if (next === 'L2') selectedId = 'jvm';
    if (next === 'L3') selectedId = 'skyframe';
    if (next === 'L4') selectedId = 'l4_an';
  }

  const activeInfo = $derived(nodeDetails[selectedId] ?? nodeDetails.jvm);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5 flex-wrap">
      <Button type="button" onclick={() => pickLevel('L1')} size="sm" variant={level === 'L1' ? 'default' : 'outline'}>L1 · Context</Button>
      <Button type="button" onclick={() => pickLevel('L2')} size="sm" variant={level === 'L2' ? 'default' : 'outline'}>L2 · Containers</Button>
      <Button type="button" onclick={() => pickLevel('L3')} size="sm" variant={level === 'L3' ? 'default' : 'outline'}>L3 · JVM Components</Button>
      <Button type="button" onclick={() => pickLevel('L4')} size="sm" variant={level === 'L4' ? 'default' : 'outline'}>L4 · Skyframe Flow</Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">Click any box to inspect</Badge>
  </div>

  {#if level === 'L1'}
    <FlowDiagram spec={C4_L1} {selectedId} onSelect={(id) => (selectedId = id)} />
  {:else if level === 'L2'}
    <FlowDiagram spec={C4_L2} {selectedId} onSelect={(id) => (selectedId = id)} />
  {:else if level === 'L3'}
    <FlowDiagram spec={C4_L3} {selectedId} onSelect={(id) => (selectedId = id)} />
  {:else}
    <FlowDiagram spec={C4_L4} {selectedId} onSelect={(id) => (selectedId = id)} />
  {/if}

  <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
    <div class="flex items-center gap-2 mb-1.5">
      <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">{activeInfo.tag}</Badge>
      <strong>{activeInfo.title}</strong>
    </div>
    <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
      {#each activeInfo.bullets as b}
        <li><GlossaryText text={b} /></li>
      {/each}
    </ul>
  </div>
</div>
