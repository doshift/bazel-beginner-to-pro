<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { activateOnKey } from '#lib/a11y';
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
    <svg viewBox="0 0 860 310" class="block h-auto w-full select-none" role="img" aria-label="C4 Level 1 System Context">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
        </marker>
      </defs>
      <!-- Lines -->
      <line x1="190" y1="155" x2="320" y2="155" stroke="#4c9aff" stroke-width="2" marker-end="url(#arr)" />
      <text x="255" y="146" fill="#94a3b8" font-size="11" text-anchor="middle">CLI / CI</text>

      <line x1="520" y1="115" x2="645" y2="62" stroke="#64748b" stroke-width="1.8" marker-end="url(#arr)" />
      <text x="580" y="78" fill="#94a3b8" font-size="10.5" text-anchor="middle">Bzlmod HTTPS</text>

      <line x1="520" y1="155" x2="645" y2="155" stroke="#3fb950" stroke-width="2" marker-end="url(#arr)" />
      <text x="582" y="146" fill="#3fb950" font-size="10.5" text-anchor="middle">gRPC REAPI v2</text>

      <line x1="520" y1="195" x2="645" y2="248" stroke="#b392f0" stroke-width="1.8" marker-end="url(#arr)" />
      <text x="580" y="236" fill="#b392f0" font-size="10.5" text-anchor="middle">BEP Protobuf</text>

      <!-- Nodes -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Devs & CI/CD" onclick={() => (selectedId = 'dev')} onkeydown={activateOnKey(() => (selectedId = 'dev'))}>
        <rect x="20" y="110" width="170" height="90" rx="6" fill="#21262f" stroke={selectedId === 'dev' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="105" y="145" fill="#e8ecf3" font-size="13" font-weight="600" text-anchor="middle">Devs & CI/CD</text>
        <text x="105" y="166" fill="#94a3b8" font-size="11" text-anchor="middle">build / test / query</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Bazel Build System" onclick={() => (selectedId = 'bazel')} onkeydown={activateOnKey(() => (selectedId = 'bazel'))}>
        <rect x="320" y="95" width="200" height="120" rx="8" fill="rgba(76,154,255,0.14)" stroke={selectedId === 'bazel' ? '#3fb950' : '#4c9aff'} stroke-width="2.5" />
        <text x="420" y="138" fill="#4c9aff" font-size="11" font-family="monospace" text-anchor="middle">[SOFTWARE SYSTEM]</text>
        <text x="420" y="162" fill="#ffffff" font-size="16" font-weight="700" text-anchor="middle">Bazel Build System</text>
        <text x="420" y="184" fill="#cbd5e1" font-size="11" text-anchor="middle">Graph + Sandbox + Cache</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="BCR & Corp Mirrors" onclick={() => (selectedId = 'bcr')} onkeydown={activateOnKey(() => (selectedId = 'bcr'))}>
        <rect x="645" y="25" width="195" height="72" rx="6" fill="#21262f" stroke={selectedId === 'bcr' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="742" y="56" fill="#e8ecf3" font-size="12.5" font-weight="600" text-anchor="middle">BCR & Corp Mirrors</text>
        <text x="742" y="75" fill="#94a3b8" font-size="10.5" text-anchor="middle">Modules & Pinned Toolchains</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Remote Cache & RBE" onclick={() => (selectedId = 'rbe')} onkeydown={activateOnKey(() => (selectedId = 'rbe'))}>
        <rect x="645" y="118" width="195" height="74" rx="6" fill="rgba(63,185,80,0.1)" stroke={selectedId === 'rbe' ? '#3fb950' : '#2f6f3e'} stroke-width="2" />
        <text x="742" y="150" fill="#3fb950" font-size="12.5" font-weight="600" text-anchor="middle">Remote Cache & RBE</text>
        <text x="742" y="169" fill="#94a3b8" font-size="10.5" text-anchor="middle">Shared AC + CAS + Workers</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="BES & Observability" onclick={() => (selectedId = 'bes')} onkeydown={activateOnKey(() => (selectedId = 'bes'))}>
        <rect x="645" y="213" width="195" height="72" rx="6" fill="rgba(179,146,240,0.1)" stroke={selectedId === 'bes' ? '#b392f0' : '#5b4a7a'} stroke-width="2" />
        <text x="742" y="244" fill="#b392f0" font-size="12.5" font-weight="600" text-anchor="middle">BES & Observability</text>
        <text x="742" y="263" fill="#94a3b8" font-size="10.5" text-anchor="middle">Telemetry, Flakes, SLSA</text>
      </g>
    </svg>

  {:else if level === 'L2'}
    <svg viewBox="0 0 860 320" class="block h-auto w-full select-none" role="img" aria-label="C4 Level 2 Containers">
      <defs>
        <marker id="arr2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
        </marker>
      </defs>
      <!-- Machine Boundary -->
      <rect x="14" y="14" width="600" height="292" rx="8" fill="none" stroke="#334155" stroke-dasharray="6 4" />
      <text x="28" y="34" fill="#64748b" font-size="11" font-family="monospace">DEVELOPER WORKSTATION / CI RUNNER</text>

      <!-- Connections -->
      <line x1="175" y1="150" x2="230" y2="150" stroke="#4c9aff" stroke-width="2" marker-end="url(#arr2)" />
      <text x="202" y="140" fill="#94a3b8" font-size="10" text-anchor="middle">gRPC</text>

      <line x1="415" y1="120" x2="455" y2="85" stroke="#e3b341" stroke-width="1.8" marker-end="url(#arr2)" />
      <line x1="415" y1="185" x2="455" y2="225" stroke="#3fb950" stroke-width="1.8" marker-end="url(#arr2)" />
      <line x1="415" y1="150" x2="650" y2="105" stroke="#3fb950" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arr2)" />
      <line x1="415" y1="165" x2="650" y2="225" stroke="#b392f0" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arr2)" />

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="C++ CLI Client" onclick={() => (selectedId = 'cli')} onkeydown={activateOnKey(() => (selectedId = 'cli'))}>
        <rect x="30" y="110" width="145" height="82" rx="6" fill="#21262f" stroke={selectedId === 'cli' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="102" y="144" fill="#e8ecf3" font-size="12.5" font-weight="600" text-anchor="middle">C++ CLI Client</text>
        <text x="102" y="164" fill="#94a3b8" font-size="10.5" text-anchor="middle">Short-lived launcher</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Bazel JVM Server" onclick={() => (selectedId = 'jvm')} onkeydown={activateOnKey(() => (selectedId = 'jvm'))}>
        <rect x="230" y="95" width="185" height="115" rx="6" fill="rgba(76,154,255,0.16)" stroke={selectedId === 'jvm' ? '#3fb950' : '#4c9aff'} stroke-width="2.5" />
        <text x="322" y="128" fill="#4c9aff" font-size="10.5" font-family="monospace" text-anchor="middle">DAEMON IN RAM</text>
        <text x="322" y="150" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle">Bazel JVM Server</text>
        <text x="322" y="172" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Skyframe + Starlark</text>
        <text x="322" y="190" fill="#cbd5e1" font-size="10.5" text-anchor="middle">1 per output_base</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Sandboxes" onclick={() => (selectedId = 'sandbox')} onkeydown={activateOnKey(() => (selectedId = 'sandbox'))}>
        <rect x="455" y="48" width="145" height="74" rx="6" fill="rgba(227,179,65,0.12)" stroke={selectedId === 'sandbox' ? '#e3b341' : '#7a6125'} stroke-width="2" />
        <text x="527" y="79" fill="#e3b341" font-size="12" font-weight="600" text-anchor="middle">Sandboxes</text>
        <text x="527" y="98" fill="#cbd5e1" font-size="10" text-anchor="middle">& Persistent Workers</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Local SSD" onclick={() => (selectedId = 'disk')} onkeydown={activateOnKey(() => (selectedId = 'disk'))}>
        <rect x="455" y="195" width="145" height="76" rx="6" fill="rgba(63,185,80,0.12)" stroke={selectedId === 'disk' ? '#3fb950' : '#2f6f3e'} stroke-width="2" />
        <text x="527" y="226" fill="#3fb950" font-size="12" font-weight="600" text-anchor="middle">Local SSD</text>
        <text x="527" y="245" fill="#cbd5e1" font-size="10" text-anchor="middle">bazel-out & --disk_cache</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Remote AC / CAS / RBE" onclick={() => (selectedId = 'rbe')} onkeydown={activateOnKey(() => (selectedId = 'rbe'))}>
        <rect x="650" y="65" width="190" height="80" rx="6" fill="#21262f" stroke={selectedId === 'rbe' ? '#3fb950' : '#454e5f'} stroke-width="2" />
        <text x="745" y="100" fill="#3fb950" font-size="12.5" font-weight="600" text-anchor="middle">Remote AC / CAS / RBE</text>
        <text x="745" y="120" fill="#94a3b8" font-size="10.5" text-anchor="middle">Shared Team Cluster</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Build Event Service" onclick={() => (selectedId = 'bes')} onkeydown={activateOnKey(() => (selectedId = 'bes'))}>
        <rect x="650" y="185" width="190" height="80" rx="6" fill="#21262f" stroke={selectedId === 'bes' ? '#b392f0' : '#454e5f'} stroke-width="2" />
        <text x="745" y="220" fill="#b392f0" font-size="12.5" font-weight="600" text-anchor="middle">Build Event Service</text>
        <text x="745" y="240" fill="#94a3b8" font-size="10.5" text-anchor="middle">BEP Metrics & Logs</text>
      </g>
    </svg>

  {:else if level === 'L3'}
    <svg viewBox="0 0 860 320" class="block h-auto w-full select-none" role="img" aria-label="C4 Level 3 JVM Components">
      <rect x="14" y="14" width="832" height="292" rx="8" fill="none" stroke="#334155" stroke-dasharray="6 4" />
      <text x="28" y="34" fill="#64748b" font-size="11" font-family="monospace">INSIDE BAZEL JVM SERVER</text>

      <!-- Central Skyframe Hub -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Skyframe Engine + Skymeld" onclick={() => (selectedId = 'skyframe')} onkeydown={activateOnKey(() => (selectedId = 'skyframe'))}>
        <rect x="295" y="108" width="270" height="104" rx="8" fill="rgba(76,154,255,0.18)" stroke={selectedId === 'skyframe' ? '#3fb950' : '#4c9aff'} stroke-width="2.5" />
        <text x="430" y="145" fill="#4c9aff" font-size="11" font-family="monospace" text-anchor="middle">INCREMENTAL DAG CORE</text>
        <text x="430" y="169" fill="#ffffff" font-size="15" font-weight="700" text-anchor="middle">Skyframe Engine + Skymeld</text>
        <text x="430" y="191" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Dirtying · Early Cutoff · Memoization</text>
      </g>

      <!-- Surrounding 5 Components -->
      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Bzlmod & Repo Resolver" onclick={() => (selectedId = 'bzlmod')} onkeydown={activateOnKey(() => (selectedId = 'bzlmod'))}>
        <rect x="35" y="55" width="215" height="72" rx="6" fill="#21262f" stroke={selectedId === 'bzlmod' ? '#4c9aff' : '#454e5f'} stroke-width="2" />
        <text x="142" y="86" fill="#e8ecf3" font-size="12.5" font-weight="600" text-anchor="middle">Bzlmod & Repo Resolver</text>
        <text x="142" y="105" fill="#94a3b8" font-size="10.5" text-anchor="middle">MVS · Lockfile · Extensions</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Starlark Rule Engine" onclick={() => (selectedId = 'starlark')} onkeydown={activateOnKey(() => (selectedId = 'starlark'))}>
        <rect x="35" y="195" width="215" height="78" rx="6" fill="#21262f" stroke={selectedId === 'starlark' ? '#e3b341' : '#454e5f'} stroke-width="2" />
        <text x="142" y="227" fill="#e3b341" font-size="12.5" font-weight="600" text-anchor="middle">Starlark Rule Engine</text>
        <text x="142" y="247" fill="#94a3b8" font-size="10.5" text-anchor="middle">Providers · depsets · Macros · Aspects</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Platforms & Toolchains" onclick={() => (selectedId = 'platforms')} onkeydown={activateOnKey(() => (selectedId = 'platforms'))}>
        <rect x="610" y="55" width="215" height="72" rx="6" fill="#21262f" stroke={selectedId === 'platforms' ? '#b392f0' : '#454e5f'} stroke-width="2" />
        <text x="717" y="86" fill="#b392f0" font-size="12.5" font-weight="600" text-anchor="middle">Platforms & Toolchains</text>
        <text x="717" y="105" fill="#94a3b8" font-size="10.5" text-anchor="middle">Constraints · Transitions · select()</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Execution & Spawn Router" onclick={() => (selectedId = 'scheduler')} onkeydown={activateOnKey(() => (selectedId = 'scheduler'))}>
        <rect x="610" y="195" width="215" height="78" rx="6" fill="rgba(63,185,80,0.1)" stroke={selectedId === 'scheduler' ? '#3fb950' : '#2f6f3e'} stroke-width="2" />
        <text x="717" y="227" fill="#3fb950" font-size="12.5" font-weight="600" text-anchor="middle">Execution & Spawn Router</text>
        <text x="717" y="247" fill="#94a3b8" font-size="10.5" text-anchor="middle">Combined Cache · BwoB · RBE</text>
      </g>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Query Engine (query/cquery/aquery)" onclick={() => (selectedId = 'query')} onkeydown={activateOnKey(() => (selectedId = 'query'))}>
        <rect x="330" y="242" width="200" height="48" rx="5" fill="#21262f" stroke={selectedId === 'query' ? '#4c9aff' : '#454e5f'} stroke-width="1.8" />
        <text x="430" y="270" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">Query Engine (query/cquery/aquery)</text>
      </g>

      <!-- Spokes -->
      <line x1="250" y1="95" x2="295" y2="135" stroke="#64748b" stroke-width="1.8" />
      <line x1="250" y1="225" x2="295" y2="185" stroke="#64748b" stroke-width="1.8" />
      <line x1="610" y1="95" x2="565" y2="135" stroke="#64748b" stroke-width="1.8" />
      <line x1="610" y1="225" x2="565" y2="185" stroke="#64748b" stroke-width="1.8" />
      <line x1="430" y1="242" x2="430" y2="212" stroke="#64748b" stroke-width="1.8" />
    </svg>

  {:else}
    <svg viewBox="0 0 860 270" class="block h-auto w-full select-none" role="img" aria-label="C4 Level 4 Skyframe Phases">
      <defs>
        <marker id="arr4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#4c9aff" />
        </marker>
      </defs>

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="1. LOADING PHASE: FileStateValue (lstat/hash)" onclick={() => (selectedId = 'l4_load')} onkeydown={activateOnKey(() => (selectedId = 'l4_load'))}>
        <rect x="25" y="45" width="240" height="175" rx="7" fill="rgba(76,154,255,0.1)" stroke={selectedId === 'l4_load' ? '#4c9aff' : '#334155'} stroke-width="2" />
        <text x="145" y="75" fill="#4c9aff" font-size="11" font-family="monospace" text-anchor="middle">1. LOADING PHASE</text>
        <rect x="48" y="92" width="194" height="34" rx="4" fill="#1b1f26" stroke="#454e5f" />
        <text x="145" y="113" fill="#e8ecf3" font-size="11.5" text-anchor="middle">FileStateValue (lstat/hash)</text>
        <rect x="48" y="140" width="194" height="34" rx="4" fill="#1b1f26" stroke="#454e5f" />
        <text x="145" y="161" fill="#e8ecf3" font-size="11.5" text-anchor="middle">PackageValue (BUILD AST)</text>
        <text x="145" y="202" fill="#94a3b8" font-size="10.5" text-anchor="middle">Emits: Target Graph</text>
      </g>

      <line x1="265" y1="132" x2="305" y2="132" stroke="#4c9aff" stroke-width="2.2" marker-end="url(#arr4)" />

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="2. ANALYSIS PHASE: BuildConfigurationValue" onclick={() => (selectedId = 'l4_an')} onkeydown={activateOnKey(() => (selectedId = 'l4_an'))}>
        <rect x="310" y="45" width="240" height="175" rx="7" fill="rgba(227,179,65,0.1)" stroke={selectedId === 'l4_an' ? '#e3b341' : '#334155'} stroke-width="2" />
        <text x="430" y="75" fill="#e3b341" font-size="11" font-family="monospace" text-anchor="middle">2. ANALYSIS PHASE</text>
        <rect x="333" y="92" width="194" height="34" rx="4" fill="#1b1f26" stroke="#454e5f" />
        <text x="430" y="113" fill="#e8ecf3" font-size="11.5" text-anchor="middle">BuildConfigurationValue</text>
        <rect x="333" y="140" width="194" height="34" rx="4" fill="#1b1f26" stroke="#454e5f" />
        <text x="430" y="161" fill="#e8ecf3" font-size="11.5" text-anchor="middle">ConfiguredTargetValue</text>
        <text x="430" y="202" fill="#94a3b8" font-size="10.5" text-anchor="middle">Pure metadata -> Lazy Actions</text>
      </g>

      <line x1="550" y1="132" x2="590" y2="132" stroke="#4c9aff" stroke-width="2.2" marker-end="url(#arr4)" />

      <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="3. EXECUTION PHASE: ActionExecutionValue" onclick={() => (selectedId = 'l4_ex')} onkeydown={activateOnKey(() => (selectedId = 'l4_ex'))}>
        <rect x="595" y="45" width="240" height="175" rx="7" fill="rgba(63,185,80,0.1)" stroke={selectedId === 'l4_ex' ? '#3fb950' : '#334155'} stroke-width="2" />
        <text x="715" y="75" fill="#3fb950" font-size="11" font-family="monospace" text-anchor="middle">3. EXECUTION PHASE</text>
        <rect x="618" y="92" width="194" height="34" rx="4" fill="#1b1f26" stroke="#454e5f" />
        <text x="715" y="113" fill="#e8ecf3" font-size="11.5" text-anchor="middle">ActionExecutionValue</text>
        <rect x="618" y="140" width="194" height="34" rx="4" fill="#1b1f26" stroke="#454e5f" />
        <text x="715" y="161" fill="#e8ecf3" font-size="11.5" text-anchor="middle">ArtifactValue (SHA-256)</text>
        <text x="715" y="202" fill="#94a3b8" font-size="10.5" text-anchor="middle">Cache Hit / Spawn / Early Cutoff</text>
      </g>

      <rect x="310" y="232" width="525" height="26" rx="4" fill="rgba(179,146,240,0.14)" stroke="#b392f0" />
      <text x="572" y="249" fill="#b392f0" font-size="11" font-family="monospace" text-anchor="middle">SKYMELD: Overlaps Analysis & Execution subgraphs concurrently</text>
    </svg>
  {/if}

  <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
    <div class="flex items-center gap-2 mb-1.5">
      <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">{activeInfo.tag}</Badge>
      <strong>{activeInfo.title}</strong>
    </div>
    <ul class="m-0 list-disc pl-[18px] text-[13px] text-muted-foreground [&>li]:mb-[5px]">
      {#each activeInfo.bullets as b}
        <li>{b}</li>
      {/each}
    </ul>
  </div>
</div>
